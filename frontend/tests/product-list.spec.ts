import { expect, test, type Page } from '@playwright/test'
import { openProducts, openShopping } from './helpers'

async function authenticatedFamily(page: Page) {
  await page.route('**/actuator/health', (route) => route.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (route) => route.fulfill({ json: { id: 'user-1', email: 'person@example.com' } }))
  await page.route('**/families/me', (route) => route.fulfill({ json: { id: 'family-1', name: 'Family' } }))
  await page.route('**/families/me/members', (route) => route.fulfill({ json: [] }))
}

test('shows every product and retains identical entries', async ({ page }) => {
  await authenticatedFamily(page)
  await page.route('**/families/me/products', (route) => route.fulfill({ json: [
    { id: 'a4044342-d9f1-4291-b839-5aa9a476d103', name: 'Tea', category: 'beverages', unit: 'litro' },
    { id: 'b4044342-d9f1-4291-b839-5aa9a476d103', name: 'Tea', category: 'beverages', unit: 'litro' },
    { id: 'c4044342-d9f1-4291-b839-5aa9a476d103', name: 'Rice', category: 'pantry_staples', unit: 'quilograma' },
  ] }))
  await page.goto('/')
  await openProducts(page)
  await expect(page.getByRole('listitem').filter({ hasText: 'Tea' })).toHaveCount(2)
  await expect(page.getByRole('button', { name: 'Tea, Beverages, litro', exact: true })).toHaveCount(2)
  await expect(page.getByRole('button', { name: 'Rice, Pantry Staples, quilograma', exact: true })).toHaveCount(1)
})

test('keeps the existing family creation flow when no family exists', async ({ page }) => {
  await page.route('**/actuator/health', (route) => route.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (route) => route.fulfill({ json: { id: 'user-1', email: 'person@example.com' } }))
  await page.route('**/families/me', (route) => route.fulfill({ status: 404, json: { code: 'FAMILY_NOT_FOUND' } }))
  await page.goto('/')
  await expect(page.getByLabel('Family name')).toBeVisible()
  await expect(page.getByLabel('Product name')).toHaveCount(0)
})
