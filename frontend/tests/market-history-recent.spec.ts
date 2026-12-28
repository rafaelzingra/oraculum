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
  await expect(page.getByRole('heading', { name: 'Markets', level: 2 })).toBeVisible()
}

test('each market row shows the date of its last purchase or that it has none, and the old blocks are gone', async ({ page }) => {
  const purchases = [
    purchase('00000000-0000-4000-8000-000000000101', '2026-03-01', stores[0]),
    purchase('00000000-0000-4000-8000-000000000102', '2026-03-03', stores[0]),
    purchase('00000000-0000-4000-8000-000000000104', '2026-03-02', stores[2]),
  ]
  await openMarkets(page, purchases)

  const row = (name: RegExp) => page.getByRole('button', { name })
  await expect(row(/^Market \(1 of 2\)/)).toContainText('Last purchase on 03/03/2026')
  await expect(row(/^Market \(2 of 2\)/)).toContainText('No purchases')
  await expect(row(/^Corner Shop/)).toContainText('Last purchase on 03/02/2026')
  await expect(page.locator('.recent-market')).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Most recently used' })).toHaveCount(0)
  await expect(page.locator('.market-history-store')).toHaveCount(0)
  await expect(page.getByText(stores[0].id)).toHaveCount(0)
})
