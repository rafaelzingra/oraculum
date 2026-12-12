import { expect, test, type Page } from '@playwright/test'
import { openPantry } from './helpers'

const firstId = '00000000-0000-4000-8000-000000000002'
const secondId = '00000000-0000-4000-8000-000000000004'
const products = [
  { id: firstId, name: 'Tea', category: 'beverages', unit: 'grama' },
  { id: secondId, name: 'Tea', category: 'beverages', unit: 'grama' },
]

async function setup(page: Page, pantryStatus: number, pantry: unknown) {
  await page.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (r) => r.fulfill({ json: { id: 'user', email: 'person@example.com' } }))
  await page.route('**/families/me', (r) => r.fulfill({ json: { id: 'family', name: 'Family' } }))
  await page.route('**/families/me/members', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/products', (r) => r.fulfill({ json: products }))
  await page.route('**/families/me/pantry', (r) => r.fulfill({ status: pantryStatus, json: pantry }))
  await page.goto('/')
  await openPantry(page)
}

test('groups exact registered totals by product identity and labels them clearly', async ({ page }) => {
  await setup(page, 200, [
    { ...products[0], registeredTotal: '1000000.000', entries: [
      { id: '00000000-0000-4000-8000-000000000006', quantity: '999999.999', recordedAt: '2026-03-01T10:00:00Z' },
      { id: '00000000-0000-4000-8000-000000000007', quantity: '0.001', recordedAt: '2026-03-02T10:00:00Z' },
    ] },
    { ...products[1], registeredTotal: '3.500', entries: [
      { id: '00000000-0000-4000-8000-000000000008', quantity: '3.500', recordedAt: '2026-03-03T10:00:00Z' },
    ] },
  ])
  await expect(page.getByRole('heading', { name: 'Registered totals' })).toBeVisible()
  await expect(page.getByText('Total received registered: 1000000,000 grama')).toBeVisible()
  await expect(page.getByText('Total received registered: 3,500 grama')).toBeVisible()
  await expect(page.locator('.panel').nth(1).getByText(firstId)).toBeVisible()
  await expect(page.locator('.panel').nth(1).getByText(secondId)).toBeVisible()
  await expect(page.getByText(/current stock|available quantity|estoque físico/i)).toHaveCount(0)
})

test('distinguishes an empty pantry from a failed pantry query', async ({ page }) => {
  await setup(page, 200, [])
  await expect(page.getByText('No pantry entries yet.')).toBeVisible()
  await page.unroute('**/families/me/pantry')
  await page.route('**/families/me/pantry', (route) => route.fulfill({ status: 500 }))
  await page.reload()
  await openPantry(page)
  await expect(page.getByText('Could not load pantry.')).toBeVisible()
  await expect(page.getByText('No pantry entries yet.')).toHaveCount(0)
})
