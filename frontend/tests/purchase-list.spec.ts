import { expect, test } from '@playwright/test'
import { openShopping, withSummary } from './helpers'

const productId = '00000000-0000-4000-8000-000000000001'
const storeId = '00000000-0000-4000-8000-000000000002'
const purchaseId = '00000000-0000-4000-8000-000000000003'

test('displays repeated items without technical IDs', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (r) => r.fulfill({ json: { id: 'user', email: 'person@example.com' } }))
  await page.route('**/families/me', (r) => r.fulfill({ json: { id: 'family', name: 'Family' } }))
  await page.route('**/families/me/members', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/products', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/stores', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list/suggestions', (route) => route.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/purchases', (r) => r.fulfill({ json: [withSummary({
    id: purchaseId, date: '2026-01-01', store: { id: storeId, name: 'Market' },
    items: [1, 2].map(() => ({
      product: { id: productId, name: 'Milk', category: 'pantry_staples', unit: 'litro' },
      quantity: '1.500', unitPrice: '2.50',
    })),
  })] }))
  await page.goto('/')
  await openShopping(page, 'Purchase history')
  await page.locator('#purchases .purchase-summary').click()
  await expect(page.getByText('Milk —')).toHaveCount(2)
  await expect(page.getByText('Market', { exact: true })).toBeVisible()
  await expect(page.getByText(purchaseId)).toHaveCount(0)
  await expect(page.getByText(productId, { exact: false })).toHaveCount(0)
  await expect(page.getByText(storeId, { exact: false })).toHaveCount(0)
})
