import { expect, test, type Page } from '@playwright/test'
import { openShopping } from './helpers'

// Feature 027 com backend real: duas compras antigas geram a sugestão; "Keep" e "Remove".
async function created(page: Page, path: string, data: object): Promise<string> {
  const response = await page.request.post(path, { data })
  expect(response.status()).toBe(201)
  return (await response.json()).id as string
}

const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10)

async function familyWithOldPurchases(page: Page, prefix: string) {
  await page.setViewportSize({ width: 360, height: 800 })
  const email = `${prefix}-${crypto.randomUUID()}@example.test`
  expect((await page.request.post('/auth/register', { data: { email, password: 'Valid123!' } })).ok()).toBe(true)
  expect((await page.request.post('/auth/login', { data: { email, password: 'Valid123!' } })).ok()).toBe(true)
  expect((await page.request.put('/auth/me/language', { data: { language: 'en' } })).status()).toBe(204)
  expect((await page.request.post('/families', { data: { name: 'Suggestion family' } })).ok()).toBe(true)
  const rice = await created(page, '/families/me/products', { name: 'Rice', category: 'pantry_staples', unit: 'quilograma' })
  const beans = await created(page, '/families/me/products', { name: 'Beans', category: 'pantry_staples', unit: 'quilograma' })
  const market = await created(page, '/families/me/stores', { name: 'Market' })
  for (const days of [90, 60]) {
    await created(page, '/families/me/purchases', {
      date: daysAgo(days), storeId: market,
      items: [{ productId: rice, quantity: '1', unitPrice: '5.00' }, { productId: beans, quantity: '1', unitPrice: '7.00' }],
    })
  }
  return { rice, beans }
}

test('shows the suggestion from real purchases and keeps it on the list', async ({ page }) => {
  const { rice } = await familyWithOldPurchases(page, 'keep')
  await page.goto('/')
  await openShopping(page, 'Shopping list')
  const section = page.getByRole('region', { name: 'Suggested items' })
  await expect(section.getByRole('listitem')).toHaveCount(2)
  await expect(section.getByRole('listitem').filter({ hasText: 'Rice' })).toHaveText(/^Rice\s*Add\s*Dismiss$/)

  await page.getByRole('button', { name: 'Add Rice to the list' }).click()
  await expect(page.getByRole('region', { name: 'Needed items' }).getByText('Rice')).toBeVisible()
  await expect(section.getByRole('listitem')).toHaveCount(1)
  const list = await (await page.request.get('/families/me/shopping-list')).json()
  expect(list.map((item: { productId: string }) => item.productId)).toEqual([rice])
})

test('removes a suggestion and keeps it hidden after reloading', async ({ page }) => {
  await familyWithOldPurchases(page, 'remove')
  await page.goto('/')
  await openShopping(page, 'Shopping list')
  const section = page.getByRole('region', { name: 'Suggested items' })
  await page.getByRole('button', { name: 'Dismiss Beans from the suggestions' }).click()
  await expect(page.getByText('Suggestion removed.')).toBeVisible()
  await expect(section.getByRole('listitem')).toHaveCount(1)

  await page.reload()
  await openShopping(page, 'Shopping list')
  await expect(section.getByRole('listitem')).toHaveCount(1)
  await expect(section).not.toContainText('Beans')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
})

test('suggests a regular product from three purchases and brings it back after finishing the list', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  const email = `recurring-${crypto.randomUUID()}@example.test`
  expect((await page.request.post('/auth/register', { data: { email, password: 'Valid123!' } })).ok()).toBe(true)
  expect((await page.request.post('/auth/login', { data: { email, password: 'Valid123!' } })).ok()).toBe(true)
  expect((await page.request.put('/auth/me/language', { data: { language: 'en' } })).status()).toBe(204)
  expect((await page.request.post('/families', { data: { name: 'Recurring family' } })).ok()).toBe(true)
  const milk = await created(page, '/families/me/products', { name: 'Milk', category: 'dairy_eggs_deli', unit: 'litro' })
  const market = await created(page, '/families/me/stores', { name: 'Market' })
  for (const days of [50, 25, 2]) {
    await created(page, '/families/me/purchases', {
      date: daysAgo(days), storeId: market, items: [{ productId: milk, quantity: '1', unitPrice: '5.00' }],
    })
  }
  await page.goto('/')
  await openShopping(page, 'Shopping list')
  const section = page.getByRole('region', { name: 'Suggested items' })
  await expect(section.getByRole('listitem').filter({ hasText: 'Milk' })).toBeVisible()

  await page.getByRole('button', { name: 'Dismiss Milk from the suggestions' }).click()
  await expect(section).toHaveCount(0)
  expect((await page.request.post('/families/me/shopping-list/finish')).status()).toBe(200)
  await page.reload()
  await openShopping(page, 'Shopping list')
  await expect(section.getByRole('listitem').filter({ hasText: 'Milk' })).toBeVisible()
})
