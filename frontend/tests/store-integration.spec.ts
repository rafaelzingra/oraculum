import { expect, test, type Page } from '@playwright/test'

async function createFamily(page: Page) {
  const email = `store-${crypto.randomUUID()}@example.test`
  const password = 'Valid123!'
  expect((await page.request.post('/auth/register', { data: { email, password } })).ok()).toBe(true)
  expect((await page.request.post('/auth/login', { data: { email, password } })).ok()).toBe(true)
  expect((await page.request.put('/auth/me/language', { data: { language: 'en' } })).status()).toBe(204)
  expect((await page.request.post('/families', { data: { name: 'Store family' } })).ok()).toBe(true)
  await page.goto('/')
  await page.getByRole('link', { name: 'Settings', exact: true }).click()
  await page.getByRole('tab', { name: 'Markets' }).click()
}

async function addStore(page: Page, name: string) {
  await page.getByRole('button', { name: 'Add store' }).click()
  const dialog = page.getByRole('dialog', { name: 'Add store' })
  await dialog.getByLabel('Store name').fill(name)
  await dialog.getByRole('button', { name: 'Add store' }).click()
}

test('persists duplicate stores independently and isolates families', async ({ page, browser, baseURL }) => {
  await createFamily(page)
  await expect(page.getByText('No stores yet.')).toBeVisible()
  for (let count = 1; count <= 2; count++) {
    await addStore(page, '  Market  ')
    await expect(page.getByText('Store created.')).toBeVisible()
    await expect(page.getByRole('listitem').filter({ hasText: 'Market' })).toHaveCount(count)
  }
  await expect(page.getByText('Market (1 of 2)', { exact: true })).toBeVisible()
  await expect(page.getByText('Market (2 of 2)', { exact: true })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('listitem').filter({ hasText: 'Market' })).toHaveCount(2)
  await expect(page.getByText('Market (1 of 2)', { exact: true })).toBeVisible()
  await expect(page.getByText('Market (2 of 2)', { exact: true })).toBeVisible()

  const other = await browser.newContext({ baseURL })
  try {
    const otherPage = await other.newPage()
    await createFamily(otherPage)
    await expect(otherPage.getByText('No stores yet.')).toBeVisible()
    await expect(otherPage.getByText('Market', { exact: true })).toHaveCount(0)
  } finally {
    await other.close()
  }
})

test('recovers a committed lost response without repeating or claiming success', async ({ page }) => {
  await createFamily(page)
  await expect(page.getByText('No stores yet.')).toBeVisible()
  let submissions = 0
  await page.route('**/families/me/stores', async (route) => {
    if (route.request().method() !== 'POST') return route.continue()
    submissions++
    const response = await route.fetch()
    expect(response.status()).toBe(201)
    await route.abort()
  })
  await addStore(page, 'Lost response market')
  await expect(page.getByText("We don't know if it was saved. Check before trying again.", { exact: true })).toBeVisible()
  await expect(page.getByText('Lost response market', { exact: true })).toBeVisible()
  await expect(page.getByText('Store created.')).toHaveCount(0)
  expect(submissions).toBe(1)
})
