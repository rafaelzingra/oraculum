import { expect, test, type Page } from '@playwright/test'
import { openProducts, openPantry, openProductCard, openShopping } from './helpers'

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

test('shows the category label in the catalog, the shopping list and the pantry', async ({ page }) => {
  await setup(page)
  await openProducts(page)
  await openProductCard(page, 'Soap, Cleaning, ea')
  await expect(page.locator('#products').getByRole('dialog').getByText('Cleaning — ea')).toBeVisible()
  await page.keyboard.press('Escape')
  await openShopping(page, 'Shopping list')
  await expect(page.getByRole('region', { name: 'Needed items' }).getByText('Soap')).toBeVisible()
  await expect(page.getByRole('region', { name: 'Needed items' }).getByText('Cleaning — ea')).toHaveCount(0)
  await page.getByRole('combobox', { name: 'Product', exact: true }).fill('Soap')
  await expect(page.getByRole('option').filter({ hasText: 'Soap' })).toContainText('Cleaning — ea')
  await expect(page.getByText('cleaning', { exact: true })).toHaveCount(0)
  await openPantry(page)
  await openProductCard(page, /^Soap, /)
  await expect(page.getByRole('dialog', { name: 'Soap' })).toBeVisible()
  await expect(page.getByRole('dialog', { name: 'Soap' })).not.toContainText('Cleaning')
})
