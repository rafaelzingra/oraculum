import { expect, test, type Page } from '@playwright/test'
import { withSummary } from './helpers'

const stores = [
  { id: '00000000-0000-4000-8000-000000000001', name: 'Market' },
  { id: '00000000-0000-4000-8000-000000000002', name: 'Market' },
]
const milk = { id: '00000000-0000-4000-8000-000000000010', name: 'Milk', category: 'dairy_eggs_deli', unit: 'litro' }

let counter = 100
function purchase(date: string, quantity: string, unitPrice: string, store = stores[0], product = milk) {
  counter++
  return withSummary({ id: `00000000-0000-4000-8000-000000000${counter}`, date, store, items: [{ product, quantity, unitPrice }] })
}

async function open(page: Page, purchases: unknown[] | number = [], hash = '#insights') {
  const writes: string[] = []
  await page.clock.setFixedTime(new Date('2026-03-15T12:00:00'))
  await page.setViewportSize({ width: 360, height: 800 })
  await page.route('**/actuator/health', (route) => route.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (route) => route.fulfill({ json: { id: 'user', email: 'person@example.com' } }))
  await page.route('**/families/me', (route) => route.fulfill({ json: { id: 'family', name: 'Family' } }))
  await page.route('**/families/me/members', (route) => route.fulfill({ json: [] }))
  await page.route('**/families/me/purchases', (route) => {
    if (route.request().method() !== 'GET') writes.push(route.request().method())
    return typeof purchases === 'number' ? route.fulfill({ status: purchases, body: '' }) : route.fulfill({ json: purchases })
  })
  await page.goto(`/${hash}`)
  if (hash) await expect(page.getByRole('heading', { name: 'Insights', level: 1 })).toBeVisible()
  return writes
}

test('shows the month total and variation, and switches months', async ({ page }) => {
  const writes = await open(page, [purchase('2026-02-10', '1.000', '100.00'), purchase('2026-03-10', '1.000', '150.00')])
  await page.getByRole('button', { name: 'Previous month' }).click()
  const card = page.locator('.insight-card').filter({ hasText: 'Spent in the month' })
  await expect(card).toContainText('R$ 100.00')
  await expect(card).toContainText('No purchases in the previous month.')
  await page.getByRole('button', { name: 'Next month' }).click()
  await expect(card).toContainText('R$ 150.00')
  await expect(card).toContainText('+50% vs 1 to 15 February')
  expect(writes).toEqual([])
})

test('lists categories, markets and cards with proportions', async ({ page }) => {
  const bread = { id: '00000000-0000-4000-8000-000000000011', name: 'Bread', category: 'bakery', unit: 'unidade' }
  await open(page, [purchase('2026-03-02', '1.000', '30.00'), purchase('2026-03-03', '1.000', '60.00', stores[1], bread),
    purchase('2026-03-04', '1.000', '10.00', stores[1], bread)])
  const categories = page.locator('section, .panel').filter({ has: page.getByRole('heading', { name: 'Where the money went' }) }).last()
  await expect(categories.getByRole('listitem')).toHaveText([/Bakery.*R\$ 70.00.*70%/, /Dairy, Eggs & Deli.*R\$ 30.00.*30%/])
  const markets = page.locator('.panel').filter({ has: page.getByRole('heading', { name: 'Markets' }) })
  await expect(markets.getByRole('listitem')).toHaveCount(2)
  await expect(markets.getByRole('listitem').first()).toContainText('R$ 70.00')
  await expect(markets.getByRole('listitem').first()).toContainText('2 purchases · R$ 35.00 per purchase')
  const products = page.locator('.panel').filter({ has: page.getByRole('heading', { name: 'Products of the month' }) })
  await expect(products.getByRole('listitem').first()).toContainText('Bread')
  await expect(products.getByRole('listitem').first()).toContainText('2 purchases')
  for (const old of ['Top category', 'Most bought product', 'Most used market']) await expect(page.getByText(old)).toHaveCount(0)
})

test('does not show price trends and the above-usual panel spans the full width', async ({ page }) => {
  await open(page, [purchase('2026-02-10', '1.000', '100.00'), purchase('2026-03-10', '1.000', '150.00')])
  await expect(page.getByText('Price trends')).toHaveCount(0)
  await expect(page.getByText('Tendências de preço')).toHaveCount(0)
  const panel = page.locator('.panel').filter({ has: page.getByRole('heading', { name: 'Above your usual' }) })
  await expect(panel).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  await page.setViewportSize({ width: 1440, height: 900 })
  const heading = await page.locator('.insight-cards').boundingBox()
  const box = await panel.boundingBox()
  expect(Math.round(box!.width)).toBe(Math.round(heading!.width))
})

// Feature 089: o total da nota é o gasto; a linha final das categorias fecha a diferença.
test('closes the categories with the undetailed line and the receipt discount', async ({ page }) => {
  const noted = (date: string, unitPrice: string, receiptTotal: string, id: string) => withSummary({
    id: `00000000-0000-4000-8000-000000000${id}`, date, store: stores[0], receiptTotal,
    items: [{ product: milk, quantity: '1.000', unitPrice }],
  })
  await open(page, [noted('2026-03-10', '80.00', '100.00', '901')])
  const categories = page.locator('.panel').filter({ has: page.getByRole('heading', { name: 'Where the money went' }) }).last()
  await expect(categories.getByRole('listitem')).toHaveText([/Dairy, Eggs & Deli.*R\$ 80.00.*80%/, /Not detailed.*R\$ 20.00.*20%/])
  await expect(page.locator('.insight-card').filter({ hasText: 'Spent in the month' })).toContainText('R$ 100.00')
})

test('shows the receipt discount as a negative value and hides the line without difference', async ({ page }) => {
  const noted = (receiptTotal: string) => withSummary({
    id: '00000000-0000-4000-8000-000000000902', date: '2026-03-10', store: stores[0], receiptTotal,
    items: [{ product: milk, quantity: '1.000', unitPrice: '100.00' }],
  })
  await open(page, [noted('90.00')])
  const categories = page.locator('.panel').filter({ has: page.getByRole('heading', { name: 'Where the money went' }) }).last()
  await expect(categories.getByRole('listitem').last()).toContainText(/Receipt discount.*-R\$ 10.00/)
  await page.unroute('**/families/me/purchases')
  await page.route('**/families/me/purchases', (route) => route.fulfill({ json: [noted('100.00')] }))
  await page.reload()
  await expect(page.getByTestId('undetailed-row')).toHaveCount(0)
})

test('keeps the undetailed line after every category, collapsed or expanded', async ({ page }) => {
  const categories = ['bakery', 'cleaning', 'produce', 'beverages', 'pantry_staples', 'dairy_eggs_deli', 'frozen']
  const purchases = [withSummary({
    id: '00000000-0000-4000-8000-000000000950', date: '2026-03-10', store: stores[0], receiptTotal: '500.00',
    items: categories.map((category, index) => ({
      product: { id: `00000000-0000-4000-8000-0000000009${60 + index}`, name: `Item ${index}`, category, unit: 'unidade' },
      quantity: '1.000', unitPrice: `${10 + index}.00`,
    })),
  })]
  await open(page, purchases)
  const panel = page.locator('.panel').filter({ has: page.getByRole('heading', { name: 'Where the money went' }) }).last()
  await expect(panel.getByRole('listitem')).toHaveCount(6)
  await expect(panel.getByRole('listitem').last()).toContainText('Not detailed')
  await expect(panel.getByRole('button', { name: /other/i })).toBeVisible()
  const lastY = async () => (await panel.getByTestId('undetailed-row').boundingBox())!.y
  const toggleY = (await panel.getByRole('button', { name: /other/i }).boundingBox())!.y
  expect(await lastY()).toBeGreaterThan(toggleY)
  await panel.getByRole('button', { name: /other/i }).click()
  await expect(panel.getByRole('listitem')).toHaveCount(8)
  await expect(panel.getByRole('listitem').last()).toContainText('Not detailed')
})
