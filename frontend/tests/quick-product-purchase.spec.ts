import { expect, test } from '@playwright/test'
import { goToShoppingTile, openShopping } from './helpers'

// Feature 088 (US3): atalho "Adicionar «nome»" no registro manual de compra.
const milk = { id: '00000000-0000-4000-8000-000000000002', name: 'Milk', category: 'dairy_eggs_deli', unit: 'litro' }
const tomato = { id: '00000000-0000-4000-8000-000000000009', name: 'Tomate', category: 'produce', unit: 'unidade', provisional: true }
const store = { id: '00000000-0000-4000-8000-000000000001', name: 'Market' }

test('creates the product by name in the manual purchase and chooses it for the item', async ({ page }) => {
  const quick: unknown[] = []
  await page.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (r) => r.fulfill({ json: { id: 'user', email: 'person@example.com' } }))
  await page.route('**/families/me', (r) => r.fulfill({ json: { id: 'family', name: 'Family' } }))
  await page.route('**/families/me/members', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/products', (r) => r.fulfill({ json: [milk] }))
  await page.route('**/families/me/products/quick', (r) => {
    quick.push(r.request().postDataJSON())
    return r.fulfill({ status: 201, json: tomato })
  })
  await page.route('**/families/me/stores', (r) => r.fulfill({ json: [store] }))
  await page.route('**/families/me/purchases', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list/suggestions', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list', (r) => r.fulfill({ json: [] }))
  await page.goto('/')
  await openShopping(page)
  await goToShoppingTile(page, 'Manual purchase')
  await page.getByLabel('Quantity 1').fill('2')
  const box = page.getByRole('combobox', { name: 'Purchase product 1' })
  await box.fill('Tomate')
  await page.getByRole('option', { name: 'Add «Tomate»' }).click()
  await expect(box).toHaveValue('Tomate')
  await expect(page.getByLabel('Quantity 1')).toHaveValue('2')
  expect(quick).toEqual([{ name: 'Tomate', category: 'produce' }])
})
