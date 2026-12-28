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
  await expect(page.getByRole('heading', { name: 'Markets', level: 2 })).toBeVisible()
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

  // As compras de cada mercado ficam na janela dele (Feature 082).
  const market = (name: RegExp) => ({ open: () => page.getByRole('button', { name }).click() })
  const dialog = page.getByRole('dialog')
  await market(/^Market \(2 of 2\)/).open()
  await expect(dialog.locator('.purchase-entry')).toHaveCount(1)
  await expect(dialog.getByRole('button', { name: /03\/02\/2026/ })).toBeVisible()
  await dialog.getByRole('button', { name: 'Close' }).click()
  await market(/^Corner Shop/).open()
  await expect(dialog.getByText('No purchases recorded for this store.')).toBeVisible()
  await dialog.getByRole('button', { name: 'Close' }).click()
  await market(/^Market \(1 of 2\)/).open()
  const firstMarket = dialog
    await expect(firstMarket.locator('.purchase-entry')).toHaveCount(3)
  // Recolhidas: só data e total; os itens só aparecem ao abrir.
  await expect(firstMarket.locator('.purchase-items')).toHaveCount(0)
  await expect(firstMarket.getByRole('button', { name: /03\/02\/2026/ })).toHaveCount(0)

  const repeatedPurchase = firstMarket.locator('.purchase-entry').filter({ hasText: '03/01/2026' })
  const toggle = repeatedPurchase.getByRole('button', { name: /^Show details of the purchase from 03\/01\/2026/ })
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  await toggle.click()
  await expect(repeatedPurchase.getByRole('button', { name: /^Hide details/ })).toHaveAttribute('aria-expanded', 'true')
  await expect(repeatedPurchase.locator('.purchase-items li')).toHaveCount(2)
  await expect(repeatedPurchase.locator('.purchase-items li').first()).toContainText('Milk')
  await expect(repeatedPurchase.locator('.purchase-items li').first()).not.toContainText(product.id)
  await repeatedPurchase.getByRole('button', { name: /^Hide details/ }).click()
  await expect(repeatedPurchase.locator('.purchase-items')).toHaveCount(0)
  await expect(firstMarket.getByRole('button', { name: /03\/03\/2026/ })).toHaveCount(2)
  await expect(page.getByText(stores[0].id)).toHaveCount(0)

  const historyText = await firstMarket.innerText()
  expect(historyText.indexOf('03/03/2026')).toBeLessThan(historyText.indexOf('03/01/2026'))
  expect(writes).toEqual([])
})

test('purchases return collapsed when the page changes', async ({ page }) => {
  const many = Array.from({ length: 21 }, (_, index) => withSummary({
    id: `00000000-0000-4000-8000-0000000002${String(index).padStart(2, '0')}`,
    date: `2026-04-${String(index + 1).padStart(2, '0')}`,
    store: stores[2],
    items: [{ product, quantity: '1.000', unitPrice: '2.00' }],
  }))
  await stubAuthenticatedFamily(page)
  await page.route('**/families/me/stores', (route) => route.fulfill({ json: stores }))
  await page.route('**/families/me/purchases', (route) => route.fulfill({ json: many }))
  await openMarkets(page)
  await page.getByRole('button', { name: /^Corner Shop/ }).click()
  const shop = page.getByRole('dialog')
  await shop.getByRole('button', { name: /^Show details/ }).first().click()
  await expect(shop.locator('.purchase-items')).toHaveCount(1)
  await shop.getByRole('button', { name: 'Next page' }).click()
  await expect(shop.locator('.purchase-entry')).toHaveCount(1)
  await expect(shop.locator('.purchase-items')).toHaveCount(0)
  await shop.getByRole('button', { name: 'Previous page' }).click()
  await expect(shop.locator('.purchase-items')).toHaveCount(0)
})
