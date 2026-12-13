import { expect, test, type Page } from '@playwright/test'
import { openPantry, openShopping } from './helpers'

const labels = ['Produce', 'Meat & Seafood', 'Dairy, Eggs & Deli', 'Bakery', 'Pantry Staples', 'Beverages', 'Frozen',
  'Snacks & Sweets', 'Cleaning', 'Personal Care', 'Baby', 'Pet', 'Other']
const soap = { id: '00000000-0000-4000-8000-000000000011', name: 'Soap', category: 'cleaning', unit: 'unidade' }

async function setup(page: Page) {
  const created: unknown[] = []
  await page.setViewportSize({ width: 360, height: 740 })
  await page.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (r) => r.fulfill({ json: { id: 'user', email: 'person@example.com' } }))
  await page.route('**/families/me', (r) => r.fulfill({ json: { id: 'family', name: 'Family' } }))
  await page.route('**/families/me/members', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/products', (r) => {
    if (r.request().method() === 'GET') return r.fulfill({ json: [soap] })
    const body = r.request().postDataJSON()
    created.push(body)
    return r.fulfill({ status: 201, json: { id: '00000000-0000-4000-8000-000000000012', ...body } })
  })
  await page.route('**/families/me/shopping-list/suggestions', (route) => route.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list', (r) => r.fulfill({ json: [
    { ...soap, id: '00000000-0000-4000-8000-000000000013', productId: soap.id, status: 'necessary', fixed: false },
  ] }))
  await page.route('**/families/me/pantry', (r) => r.fulfill({ json: [
    { productId: soap.id, name: soap.name, category: soap.category, unit: soap.unit, status: 'in_stock', adjusted: false, lastPurchaseDate: '2026-12-01' },
  ] }))
  await page.goto('/')
  return created
}

test('offers only the 13 standard categories and sends the code', async ({ page }) => {
  const created = await setup(page)
  await openShopping(page)
  const options = page.getByLabel('Product category').locator('option')
  await expect(options).toHaveText(['Select a category', ...labels])
  await page.getByLabel('Product name').fill('Detergent')
  await page.getByLabel('Product category').selectOption({ label: 'Cleaning' })
  await page.getByLabel('Product unit').selectOption('unidade')
  await page.getByRole('button', { name: 'Add product' }).click()
  await expect(page.getByText('Product created.')).toBeVisible()
  expect(created).toEqual([{ name: 'Detergent', category: 'cleaning', unit: 'unidade' }])
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
})

test('shows the category label in the catalog, the shopping list and the pantry', async ({ page }) => {
  await setup(page)
  await openShopping(page)
  await expect(page.locator('#products').getByText('Cleaning — unidade')).toBeVisible()
  await expect(page.getByRole('region', { name: 'Needed items' }).getByText('Cleaning — unidade')).toBeVisible()
  await expect(page.getByLabel('Product', { exact: true }).locator('option', { hasText: 'Soap — Cleaning — unidade' })).toHaveCount(1)
  await expect(page.getByText('cleaning', { exact: true })).toHaveCount(0)
  await openPantry(page)
  await expect(page.getByRole('listitem').filter({ hasText: 'Last purchase' }).getByText('Cleaning — unidade')).toBeVisible()
})
