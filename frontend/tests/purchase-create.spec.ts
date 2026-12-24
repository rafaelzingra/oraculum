import { expect, test, type Page } from '@playwright/test'
import { chooseProduct, goToShoppingTile, openShopping, withSummary } from './helpers'

const storeId = '00000000-0000-4000-8000-000000000001'
const productId = '00000000-0000-4000-8000-000000000002'
const purchaseId = '00000000-0000-4000-8000-000000000003'
const product = { id: productId, name: 'Milk', category: 'pantry_staples', unit: 'litro' }
const store = { id: storeId, name: 'Market' }

async function setup(page: Page) {
  await page.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (r) => r.fulfill({ json: { id: 'user', email: 'person@example.com' } }))
  await page.route('**/families/me', (r) => r.fulfill({ json: { id: 'family', name: 'Family' } }))
  await page.route('**/families/me/members', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/products', (r) => r.fulfill({ json: [product] }))
  await page.route('**/families/me/stores', (r) => r.fulfill({ json: [store] }))
  await page.route('**/families/me/shopping-list/suggestions', (route) => route.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list', (r) => r.fulfill({ json: [] }))
}

async function fillPurchase(page: Page) {
  await page.getByLabel('Purchase date').fill('2026-01-01')
  await page.getByLabel('Purchase store').selectOption(storeId)
  await chooseProduct(page.getByLabel('Purchase product 1'), 'Milk')
  await page.getByLabel('Quantity 1').fill('1,5')
  await page.getByLabel('Unit price 1').fill('2,50')
}

test('registers a purchase and cancels without sending', async ({ page }) => {
  await setup(page)
  let writes = 0
  const stored: unknown[] = []
  await page.route('**/families/me/purchases', (route) => {
    if (route.request().method() === 'GET') return route.fulfill({ json: stored })
    writes++
    expect(route.request().postDataJSON()).toEqual({
      date: '2026-01-01', storeId, items: [{ productId, quantity: '1.5', unitPrice: '2.50' }],
    })
    const purchase = withSummary({
      id: purchaseId, date: '2026-01-01', store,
      items: [{ product, quantity: '1.500', unitPrice: '2.50' }],
    })
    stored.push(purchase)
    return route.fulfill({ status: 201, json: purchase })
  })
  await page.goto('/')
  await openShopping(page, 'Manual purchase')
  await fillPurchase(page)
  await page.getByRole('button', { name: 'Register purchase' }).click()
  await expect(page.getByText('Purchase registered.')).toBeVisible()
  await goToShoppingTile(page, 'Purchase history')
  await expect(page.locator('#purchases').getByText('01/01/2026', { exact: true })).toBeVisible()
  await expect(page.getByText(purchaseId)).toHaveCount(0)
  await goToShoppingTile(page, 'Manual purchase')
  await fillPurchase(page)
  await page.getByRole('button', { name: 'Cancel purchase' }).click()
  expect(writes).toBe(1)
})
