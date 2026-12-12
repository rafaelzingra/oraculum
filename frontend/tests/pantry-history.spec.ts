import { expect, test } from '@playwright/test'
import { openPantry } from './helpers'

const productId = '00000000-0000-4000-8000-000000000002'
const homonymId = '00000000-0000-4000-8000-000000000004'
const firstEntryId = '00000000-0000-4000-8000-000000000003'
const secondEntryId = '00000000-0000-4000-8000-000000000005'
const products = [
  { id: productId, name: 'Milk', category: 'pantry_staples', unit: 'litro' },
  { id: homonymId, name: 'Milk', category: 'pantry_staples', unit: 'grama' },
]

test('keeps repeated pantry entries separate and identifies homonyms in history', async ({ page }) => {
  await page.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (r) => r.fulfill({ json: { id: 'user', email: 'person@example.com' } }))
  await page.route('**/families/me', (r) => r.fulfill({ json: { id: 'family', name: 'Family' } }))
  await page.route('**/families/me/members', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/products', (r) => r.fulfill({ json: products }))
  await page.route('**/families/me/pantry', (r) => r.fulfill({ json: [
    { ...products[0], registeredTotal: '3.500', entries: [
      { id: firstEntryId, quantity: '1.500', recordedAt: '2026-03-01T10:00:00Z' },
      { id: secondEntryId, quantity: '2.000', recordedAt: '2026-03-02T10:00:00Z' },
    ] },
    { ...products[1], registeredTotal: '1.000', entries: [
      { id: '00000000-0000-4000-8000-000000000006', quantity: '1.000', recordedAt: '2026-03-03T10:00:00Z' },
    ] },
  ] }))
  await page.goto('/')
  await openPantry(page)
  await expect(page.getByRole('heading', { name: 'Entry history' })).toBeVisible()
  await expect(page.getByText(firstEntryId)).toBeVisible()
  await expect(page.getByText(secondEntryId)).toBeVisible()
  await expect(page.locator('.panel').nth(2).getByText(productId, { exact: true })).toHaveCount(2)
  await expect(page.locator('.panel').nth(2).getByText(homonymId, { exact: true })).toHaveCount(1)
  await expect(page.getByText('1,500 litro')).toBeVisible()
  await expect(page.getByText('2,000 litro')).toBeVisible()
})
