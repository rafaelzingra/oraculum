import { expect, test } from '@playwright/test'
import { openShopping, withSummary } from './helpers'

const productId = '00000000-0000-4000-8000-000000000001'
const storeId = '00000000-0000-4000-8000-000000000002'
const purchaseId = '00000000-0000-4000-8000-000000000003'

test('displays stored identities and repeated items', async ({ page }) => {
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
  await openShopping(page)
  await expect(page.getByText(purchaseId)).toBeVisible()
  await expect(page.getByText(productId, { exact: false })).toHaveCount(2)
  await expect(page.getByText(storeId, { exact: false })).toBeVisible()
})

test('distinguishes an empty purchase list from a failed query', async ({ page }) => {
  await page.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (r) => r.fulfill({ json: { id: 'user', email: 'person@example.com' } }))
  await page.route('**/families/me', (r) => r.fulfill({ json: { id: 'family', name: 'Family' } }))
  await page.route('**/families/me/members', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/products', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/stores', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list/suggestions', (route) => route.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/purchases', (r) => r.fulfill({ json: [] }))
  await page.goto('/')
  await openShopping(page)
  await expect(page.getByText('No purchases yet.')).toBeVisible()
  await page.route('**/families/me/purchases', (r) => r.fulfill({ status: 500 }))
  await page.reload()
  await expect(page.getByText('Could not load purchases.')).toBeVisible()
  await expect(page.getByText('No purchases yet.')).toHaveCount(0)
})

test('rejects a purchase list using invalid decimal transport syntax', async ({ page }) => {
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
    items: [{ product: { id: productId, name: 'Milk', category: 'pantry_staples', unit: 'litro' },
      quantity: '1,5', unitPrice: '2.50' }],
  })] }))
  await page.goto('/')
  await openShopping(page)
  await expect(page.getByText('Invalid purchase response.')).toBeVisible()
  await expect(page.getByText(purchaseId)).toHaveCount(0)
})
