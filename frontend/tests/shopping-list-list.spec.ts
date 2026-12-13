import { expect, test, type Page } from '@playwright/test'
import { openShopping } from './helpers'

const products = [
  { id: 'a4044342-d9f1-4291-b839-5aa9a476d103', name: 'Milk', category: 'dairy_eggs_deli', unit: 'litro' },
  { id: 'c4044342-d9f1-4291-b839-5aa9a476d103', name: 'Rice', category: 'pantry_staples', unit: 'quilograma' },
]

async function authenticatedFamily(page: Page) {
  await page.route('**/actuator/health', (route) => route.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (route) => route.fulfill({ json: { id: 'user-1', email: 'person@example.com' } }))
  await page.route('**/families/me', (route) => route.fulfill({ json: { id: 'family-1', name: 'Family' } }))
  await page.route('**/families/me/members', (route) => route.fulfill({ json: [] }))
  await page.route('**/families/me/products', (route) => route.fulfill({ json: products }))
}

test('distinguishes an empty list from a failed query', async ({ page }) => {
  await authenticatedFamily(page)
  let fail = false
  await page.route('**/families/me/shopping-list/suggestions', (route) => route.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list', (route) => fail
    ? route.fulfill({ status: 500 })
    : route.fulfill({ json: [] }))
  await page.goto('/')
  await openShopping(page)
  await expect(page.getByText('No shopping list items yet.')).toBeVisible()
  fail = true
  await page.reload()
  await expect(page.getByText('Could not load the shopping list.')).toBeVisible()
  await expect(page.getByText('No shopping list items yet.')).toHaveCount(0)
})

test('asks the user to sign in again when list access expires', async ({ page }) => {
  await authenticatedFamily(page)
  await page.route('**/families/me/shopping-list/suggestions', (route) => route.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list', (route) => route.fulfill({ status: 401 }))

  await page.goto('/')
  await openShopping(page)
  await expect(page.getByText('Please sign in again.')).toBeVisible()
  await expect(page.getByText('No shopping list items yet.')).toHaveCount(0)
})

test('shows necessary and completed items in separate sections', async ({ page }) => {
  await authenticatedFamily(page)
  await page.route('**/families/me/shopping-list/suggestions', (route) => route.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list', (route) => route.fulfill({ json: [
    { ...products[0], id: 'b4044342-d9f1-4291-b839-5aa9a476d103', productId: products[0].id, status: 'necessary', fixed: false },
    { ...products[1], id: 'd4044342-d9f1-4291-b839-5aa9a476d103', productId: products[1].id, status: 'completed', fixed: false },
  ] }))

  await page.goto('/')
  await openShopping(page)
  await expect(page.getByRole('region', { name: 'Needed items' })).toContainText('Milk')
  await expect(page.getByRole('region', { name: 'Completed items' })).toContainText('Rice')
  await expect(page.getByRole('region', { name: 'Needed items' })).not.toContainText('Rice')
  await expect(page.getByRole('region', { name: 'Completed items' })).not.toContainText('Milk')
})
