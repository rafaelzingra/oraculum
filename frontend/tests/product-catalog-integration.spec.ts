import { expect, test, type Page } from '@playwright/test'
import { openProducts, openProductForm, openShopping } from './helpers'

async function createFamily(page: Page, suffix: string) {
  const email = `product-${suffix}-${crypto.randomUUID()}@example.test`
  const password = 'Valid123!'
  expect((await page.request.post('/auth/register', { data: { email, password } })).ok()).toBe(true)
  expect((await page.request.post('/auth/login', { data: { email, password } })).ok()).toBe(true)
  expect((await page.request.put('/auth/me/language', { data: { language: 'en' } })).status()).toBe(204)
  expect((await page.request.post('/families', { data: { name: `Family ${suffix}` } })).ok()).toBe(true)
  await page.goto('/')
  await openProducts(page)
}

test('persists every unit and duplicates without sharing between families', async ({ page, browser, baseURL }) => {
  await createFamily(page, 'first')
  let created = 0
  for (const unit of ['unidade', 'grama', 'quilograma', 'mililitro', 'litro']) {
    await openProductForm(page)
    await page.getByLabel('Product name').fill('Tea')
    await page.getByLabel('Product category').selectOption(unit === 'litro' ? 'beverages' : 'pantry_staples')
    await page.getByLabel('Product unit').selectOption(unit)
    await page.getByRole('button', { name: 'Create product' }).click()
    await expect(page.getByText('Product created.')).toBeVisible()
    await expect(page.getByRole('listitem').filter({ hasText: 'Tea' })).toHaveCount(++created)
  }
  await openProductForm(page)
  await page.getByLabel('Product name').fill('Tea')
  await page.getByLabel('Product category').selectOption('beverages')
  await page.getByLabel('Product unit').selectOption('litro')
  await page.getByRole('button', { name: 'Create product' }).click()
  await expect(page.getByRole('listitem').filter({ hasText: 'Tea' })).toHaveCount(6)
  await page.reload()
  await expect(page.getByRole('listitem').filter({ hasText: 'Tea' })).toHaveCount(6)
  for (const unit of ['unidade', 'grama', 'quilograma', 'mililitro']) {
    await expect(page.getByRole('button', { name: `Tea, Pantry Staples, ${unit}`, exact: true })).toBeVisible()
  }
  await expect(page.getByRole('button', { name: 'Tea, Beverages, litro', exact: true })).toHaveCount(2)

  const otherContext = await browser.newContext({ baseURL })
  try {
    const otherPage = await otherContext.newPage()
    await createFamily(otherPage, 'second')
    await expect(otherPage.getByText('No products yet.')).toBeVisible()
    await expect(otherPage.getByText('Tea', { exact: true })).toHaveCount(0)
  } finally {
    await otherContext.close()
  }
})

test('refreshes after a committed product response is lost without retrying or claiming success', async ({ page }) => {
  await createFamily(page, 'lost-response')
  await expect(page.getByText('No products yet.')).toBeVisible()
  let submissions = 0
  await page.route('**/families/me/products', async (route) => {
    if (route.request().method() !== 'POST') return route.continue()
    submissions++
    const response = await route.fetch()
    expect(response.status()).toBe(201)
    await route.abort()
  })
  await openProductForm(page)
  await page.getByLabel('Product name').fill('Lost response tea')
  await page.getByLabel('Product category').selectOption('beverages')
  await page.getByLabel('Product unit').selectOption('litro')
  await page.getByRole('button', { name: 'Create product' }).click()
  await expect(page.getByText("We don't know if it was saved. Check before trying again.", { exact: true })).toBeVisible()
  await expect(page.getByText('Lost response tea', { exact: true })).toBeVisible()
  await expect(page.getByText('Product created.')).toHaveCount(0)
  expect(submissions).toBe(1)
})
