import { expect, test, type Page } from '@playwright/test'
import { withSummary } from './helpers'

const stores = [
  { id: '00000000-0000-4000-8000-000000000001', name: 'Market' },
  { id: '00000000-0000-4000-8000-000000000002', name: 'Market' },
  { id: '00000000-0000-4000-8000-000000000003', name: 'Corner Shop' },
]

const product = { id: '00000000-0000-4000-8000-000000000010', name: 'Milk', category: 'pantry_staples', unit: 'litro' }
const repeatedItem = { product, quantity: '1.500', unitPrice: '2.50' }
const purchases = ([
  {
    id: '00000000-0000-4000-8000-000000000101',
    date: '2026-03-01',
    store: stores[0],
    items: [repeatedItem, repeatedItem],
  },
  {
    id: '00000000-0000-4000-8000-000000000102',
    date: '2026-03-03',
    store: stores[0],
    items: [{ product, quantity: '2.000', unitPrice: '3.50' }],
  },
  {
    id: '00000000-0000-4000-8000-000000000103',
    date: '2026-03-03',
    store: stores[0],
    items: [{ product, quantity: '2.000', unitPrice: '3.50' }],
  },
  {
    id: '00000000-0000-4000-8000-000000000104',
    date: '2026-03-02',
    store: stores[1],
    items: [{ product, quantity: '1.000', unitPrice: '4.00' }],
  },
]).map(withSummary)

async function stubAuthenticatedFamily(page: Page) {
  await page.route('**/actuator/health', (route) => route.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (route) => route.fulfill({ json: { id: 'user', email: 'person@example.com' } }))
  await page.route('**/families/me', (route) => route.fulfill({ json: { id: 'family', name: 'Family' } }))
  await page.route('**/families/me/members', (route) => route.fulfill({ json: [] }))
}

async function openMarkets(page: Page) {
  await page.goto('/#markets')
  await expect(page.getByRole('heading', { name: 'Markets', level: 1 })).toBeVisible()
}

test('groups purchases by store identity and preserves purchase and item multiplicity', async ({ page }) => {
  await stubAuthenticatedFamily(page)
  await page.route('**/families/me/stores', (route) => route.fulfill({ json: stores }))
  await page.route('**/families/me/purchases', (route) => route.fulfill({ json: purchases }))

  const writes: string[] = []
  page.on('request', (request) => {
    const url = new URL(request.url())
    if (url.pathname.startsWith('/families/me/') && request.method() !== 'GET') writes.push(request.method())
  })

  await openMarkets(page)

  const firstMarket = page.locator('.market-history-store').filter({ hasText: stores[0].id })
  const homonymousMarket = page.locator('.market-history-store').filter({ hasText: stores[1].id })
  const emptyMarket = page.locator('.market-history-store').filter({ hasText: stores[2].id })
  await expect(firstMarket).toHaveCount(1)
  await expect(homonymousMarket).toHaveCount(1)
  await expect(emptyMarket).toHaveCount(1)
  await expect(firstMarket.getByText(purchases[0].id, { exact: true })).toBeVisible()
  await expect(homonymousMarket.getByText(purchases[3].id, { exact: true })).toBeVisible()
  await expect(firstMarket.getByText(purchases[3].id, { exact: true })).toHaveCount(0)

  const repeatedPurchase = firstMarket.locator('.purchase-entry').filter({ hasText: purchases[0].id })
  await expect(repeatedPurchase.locator('.purchase-items li')).toHaveCount(2)
  await expect(repeatedPurchase.locator('.purchase-items li').first()).toContainText(product.id)
  await expect(firstMarket.getByText(purchases[1].id, { exact: true })).toBeVisible()
  await expect(firstMarket.getByText(purchases[2].id, { exact: true })).toBeVisible()
  await expect(emptyMarket.getByText('No purchases recorded for this store.')).toBeVisible()

  const historyText = await firstMarket.innerText()
  expect(historyText.indexOf(purchases[1].id)).toBeLessThan(historyText.indexOf(purchases[0].id))
  expect(writes).toEqual([])
})

test('distinguishes empty history from store and purchase query failures', async ({ page }) => {
  await stubAuthenticatedFamily(page)
  let failure: 'none' | 'stores' | 'purchases' = 'none'
  await page.route('**/families/me/stores', (route) => failure === 'stores'
    ? route.fulfill({ status: 500 })
    : route.fulfill({ json: [] }))
  await page.route('**/families/me/purchases', (route) => failure === 'purchases'
    ? route.fulfill({ status: 500 })
    : route.fulfill({ json: [] }))

  await openMarkets(page)
  await expect(page.getByText('No purchases recorded yet.').first()).toBeVisible()

  failure = 'purchases'
  await page.reload()
  await expect(page.getByText('Could not load purchases.')).toBeVisible()
  await expect(page.getByText('No purchases recorded yet.')).toHaveCount(0)

  failure = 'stores'
  await page.reload()
  await expect(page.getByText('Could not load stores.').first()).toBeVisible()
  await expect(page.getByText('No purchases recorded yet.')).toHaveCount(0)
})

test('shows expired-session state without displaying purchase history', async ({ page }) => {
  await stubAuthenticatedFamily(page)
  await page.route('**/families/me/stores', (route) => route.fulfill({ status: 401 }))
  await page.route('**/families/me/purchases', (route) => route.fulfill({ status: 401 }))

  await openMarkets(page)

  await expect(page.getByText('Please sign in again.').first()).toBeVisible()
  await expect(page.getByText('No purchases recorded yet.')).toHaveCount(0)
  await expect(page.getByText(purchases[0].id, { exact: true })).toHaveCount(0)
})

test('does not request market data when the authenticated account has no family', async ({ page }) => {
  await page.route('**/actuator/health', (route) => route.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (route) => route.fulfill({ json: { id: 'user', email: 'person@example.com' } }))
  await page.route('**/families/me', (route) => route.fulfill({ status: 404, json: { code: 'FAMILY_NOT_FOUND' } }))
  let marketRequests = 0
  await page.route('**/families/me/stores', (route) => {
    marketRequests++
    return route.fulfill({ json: stores })
  })
  await page.route('**/families/me/purchases', (route) => {
    marketRequests++
    return route.fulfill({ json: purchases })
  })

  await page.goto('/')

  await expect(page.getByText('No family created yet.')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Markets', exact: true })).toHaveCount(0)
  expect(marketRequests).toBe(0)
})
