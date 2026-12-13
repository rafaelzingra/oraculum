import { expect, test, type Page } from '@playwright/test'
import { withSummary } from './helpers'

const stores = [
  { id: '00000000-0000-4000-8000-000000000001', name: 'Market' },
  { id: '00000000-0000-4000-8000-000000000002', name: 'Market' },
  { id: '00000000-0000-4000-8000-000000000003', name: 'Corner Shop' },
]

const product = { id: '00000000-0000-4000-8000-000000000010', name: 'Milk', category: 'pantry_staples', unit: 'litro' }

function purchase(id: string, date: string, store: typeof stores[number]) {
  return withSummary({
    id,
    date,
    store,
    items: [{ product, quantity: '1.000', unitPrice: '2.50' }],
  })
}

async function openMarkets(page: Page, purchases: ReturnType<typeof purchase>[], storesData = stores) {
  await page.route('**/actuator/health', (route) => route.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (route) => route.fulfill({ json: { id: 'user', email: 'person@example.com' } }))
  await page.route('**/families/me', (route) => route.fulfill({ json: { id: 'family', name: 'Family' } }))
  await page.route('**/families/me/members', (route) => route.fulfill({ json: [] }))
  await page.route('**/families/me/stores', (route) => route.fulfill({ json: storesData }))
  await page.route('**/families/me/purchases', (route) => route.fulfill({ json: purchases }))
  await page.goto('/#markets')
  await expect(page.getByRole('heading', { name: 'Markets', level: 1 })).toBeVisible()
}

test('shows every store tied for the most recent recorded purchase date', async ({ page }) => {
  const purchases = [
    purchase('00000000-0000-4000-8000-000000000101', '2026-03-01', stores[0]),
    purchase('00000000-0000-4000-8000-000000000102', '2026-03-03', stores[0]),
    purchase('00000000-0000-4000-8000-000000000103', '2026-03-03', stores[1]),
    purchase('00000000-0000-4000-8000-000000000104', '2026-03-02', stores[2]),
  ]
  await openMarkets(page, purchases)

  const summary = page.locator('.recent-market')
  await expect(summary.getByText('Most recent purchase date: 2026-03-03')).toBeVisible()
  await expect(summary.getByText(stores[0].id, { exact: true })).toBeVisible()
  await expect(summary.getByText(stores[1].id, { exact: true })).toBeVisible()
  await expect(summary.getByText(stores[2].id, { exact: true })).toHaveCount(0)
})

test('considers a future purchase date according to its recorded value', async ({ page }) => {
  const purchases = [
    purchase('00000000-0000-4000-8000-000000000101', '2026-03-03', stores[0]),
    purchase('00000000-0000-4000-8000-000000000102', '2099-01-01', stores[2]),
  ]
  await openMarkets(page, purchases)

  const summary = page.locator('.recent-market')
  await expect(summary.getByText('Most recent purchase date: 2099-01-01')).toBeVisible()
  await expect(summary.getByText(stores[2].id, { exact: true })).toBeVisible()
  await expect(summary.getByText(stores[0].id, { exact: true })).toHaveCount(0)
  await expect(summary.getByText(/created/i)).toHaveCount(0)
})

test('shows no recent store when the family has no purchases', async ({ page }) => {
  await openMarkets(page, [], [])

  const summary = page.locator('.recent-market')
  await expect(summary.getByText('No recent market to show.')).toBeVisible()
})
