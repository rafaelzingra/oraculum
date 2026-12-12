import { expect, test, type Page } from '@playwright/test'
import { openPantry } from './helpers'

const productId = '00000000-0000-4000-8000-000000000002'
const homonymId = '00000000-0000-4000-8000-000000000004'
const entryId = '00000000-0000-4000-8000-000000000003'
const product = { id: productId, name: 'Milk', category: 'pantry_staples', unit: 'litro' }
const homonym = { ...product, id: homonymId, category: 'pantry_staples', unit: 'grama' }
const recordedAt = '2026-03-01T10:00:00Z'
const entry = { id: entryId, quantity: '1.500', recordedAt }
const grouped = { ...product, registeredTotal: '1.500', entries: [entry] }

async function setup(page: Page, products = [product]) {
  await page.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (r) => r.fulfill({ json: { id: 'user', email: 'person@example.com' } }))
  await page.route('**/families/me', (r) => r.fulfill({ json: { id: 'family', name: 'Family' } }))
  await page.route('**/families/me/members', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/products', (r) => r.fulfill({ json: products }))
}

test('registers a pantry entry, refreshes totals, and cancels without sending', async ({ page }) => {
  await setup(page, [product, homonym])
  let pantryEntries: typeof grouped[] = []
  let writes = 0
  await page.route('**/families/me/pantry', (route) => route.fulfill({ json: pantryEntries }))
  await page.route('**/families/me/pantry/entries', (route) => {
    writes++
    expect(route.request().postDataJSON()).toEqual({ productId, quantity: '1.5' })
    pantryEntries = [grouped]
    return route.fulfill({ status: 201, json: { id: entryId, product, quantity: '1.500', recordedAt } })
  })
  await page.goto('/')
  await openPantry(page)
  await expect(page.getByText('No pantry entries yet.')).toBeVisible()
  await expect(page.getByLabel('Pantry product').locator('option', { hasText: homonymId })).toHaveCount(1)
  await page.getByLabel('Pantry product').selectOption(productId)
  await page.getByLabel('Received quantity').fill('0')
  await page.getByRole('button', { name: 'Register entry' }).click()
  await expect(page.getByText('Select a product and enter a valid received quantity.')).toBeVisible()
  expect(writes).toBe(0)
  await page.getByLabel('Received quantity').fill('1,5')
  await page.getByRole('button', { name: 'Register entry' }).click()
  await expect(page.getByText('Entry registered.')).toBeVisible()
  await expect(page.getByText('Total received registered: 1,500 litro')).toBeVisible()
  await expect(page.getByText(entryId)).toBeVisible()
  await page.getByLabel('Pantry product').selectOption(productId)
  await page.getByLabel('Received quantity').fill('2')
  await page.getByRole('button', { name: 'Cancel entry' }).click()
  expect(writes).toBe(1)
})

test('does not resubmit when the response is unknown and distinguishes empty catalog from failures', async ({ page }) => {
  await setup(page, [])
  let reads = 0
  let writes = 0
  await page.route('**/families/me/pantry', (route) => {
    reads++
    return route.fulfill({ json: [] })
  })
  await page.route('**/families/me/pantry/entries', (route) => {
    writes++
    return route.fulfill({ status: 500 })
  })
  await page.goto('/')
  await openPantry(page)
  await expect(page.getByText('Add a product before registering a pantry entry.')).toBeVisible()
  await expect(page.getByText('No pantry entries yet.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Register entry' })).toBeDisabled()
  expect(writes).toBe(0)
  await page.route('**/families/me/products', (route) => route.fulfill({ status: 500 }))
  await page.reload()
  await expect(page.getByText('Could not load products.')).toBeVisible()
  await expect(page.getByText('Add a product before registering a pantry entry.')).toHaveCount(0)
  expect(reads).toBe(2)
})

test('recovers an unknown create outcome by reading without repeating the request', async ({ page }) => {
  await setup(page)
  let reads = 0
  let writes = 0
  await page.route('**/families/me/pantry', (route) => {
    reads++
    return route.fulfill({ json: [] })
  })
  await page.route('**/families/me/pantry/entries', (route) => {
    writes++
    return route.fulfill({ status: 500 })
  })
  await page.goto('/')
  await openPantry(page)
  await page.getByLabel('Pantry product').selectOption(productId)
  await page.getByLabel('Received quantity').fill('1')
  await page.getByRole('button', { name: 'Register entry' }).click()
  await expect(page.getByText('Outcome unknown.')).toBeVisible()
  await expect(page.getByText(/another submission may create an additional pantry entry/i)).toBeVisible()
  expect(writes).toBe(1)
  expect(reads).toBe(2)
})
