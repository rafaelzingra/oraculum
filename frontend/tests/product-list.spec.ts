import { expect, test, type Page } from '@playwright/test'
import { openShopping } from './helpers'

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
  await openShopping(page)
  await expect(page.getByRole('listitem').filter({ hasText: 'Tea' })).toHaveCount(2)
  await expect(page.getByRole('listitem').filter({ hasText: 'Beverages — litro' })).toHaveCount(2)
  await expect(page.getByRole('listitem').filter({ hasText: 'Pantry Staples — quilograma' })).toHaveCount(1)
})

test('distinguishes empty catalog and loading failure', async ({ page }) => {
  await authenticatedFamily(page)
  let fail = false
  await page.route('**/families/me/products', (route) => fail
    ? route.fulfill({ status: 500 })
    : route.fulfill({ json: [] }))
  await page.goto('/')
  await openShopping(page)
  await expect(page.getByText('No products yet.')).toBeVisible()
  fail = true
  await page.reload()
  await expect(page.getByText('Could not load products.')).toBeVisible()
  await expect(page.getByText('No products yet.')).toHaveCount(0)
})

test('does not submit while initial catalog request is pending', async ({ page }) => {
  await authenticatedFamily(page)
  let release: () => void = () => {}
  const pending = new Promise<void>((resolve) => { release = resolve })
  await page.route('**/families/me/products', async (route) => {
    await pending
    return route.fulfill({ json: [] })
  })
  try {
    await page.goto('/')
    await openShopping(page)
    await expect(page.getByText('Loading products...')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Add product' })).toBeDisabled()
    release()
    await expect(page.getByRole('button', { name: 'Add product' })).toBeEnabled()
  } finally {
    release()
  }
})

test('keeps the existing family creation flow when no family exists', async ({ page }) => {
  await page.route('**/actuator/health', (route) => route.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (route) => route.fulfill({ json: { id: 'user-1', email: 'person@example.com' } }))
  await page.route('**/families/me', (route) => route.fulfill({ status: 404, json: { code: 'FAMILY_NOT_FOUND' } }))
  await page.goto('/')
  await expect(page.getByLabel('Family name')).toBeVisible()
  await expect(page.getByLabel('Product name')).toHaveCount(0)
})
