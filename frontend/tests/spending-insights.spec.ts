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
  const card = page.locator('.insight-card').filter({ hasText: 'Total spent' })
  await expect(card).toContainText('R$ 100,00')
  await expect(card).toContainText('No purchases in the previous month.')
  await page.getByRole('button', { name: 'Next month' }).click()
  await expect(card).toContainText('R$ 150,00')
  await expect(card).toContainText('+50% vs previous month')
  expect(writes).toEqual([])
})

test('shows the empty state without a purchase history', async ({ page }) => {
  await open(page, [])
  await expect(page.getByText('No purchases yet.')).toBeVisible()
  await expect(page.getByText('R$ 0,00')).toHaveCount(0)
})

test('does not claim an empty history when loading fails', async ({ page }) => {
  await open(page, 500)
  await expect(page.getByText('Could not load purchases.')).toBeVisible()
  await expect(page.getByText('No purchases yet.')).toHaveCount(0)
})

test('shows zero for a month without purchases', async ({ page }) => {
  await open(page, [purchase('2026-03-10', '1.000', '150.00')])
  await page.getByRole('button', { name: 'Previous month' }).click()
  await page.getByRole('button', { name: 'Previous month' }).click()
  await expect(page.getByText('No purchases in this month.')).toBeVisible()
  await expect(page.locator('.insight-card').filter({ hasText: 'Total spent' })).toContainText('R$ 0,00')
})

test('navigates from the menu link', async ({ page }) => {
  await open(page, [purchase('2026-03-10', '1.000', '150.00')], '')
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Insights', exact: true }).click()
  await expect(page).toHaveURL(/#insights$/)
  await expect(page.getByRole('heading', { name: 'Insights', level: 1 })).toBeVisible()
})

test('lists categories, markets and cards with proportions', async ({ page }) => {
  const bread = { id: '00000000-0000-4000-8000-000000000011', name: 'Bread', category: 'bakery', unit: 'unidade' }
  await open(page, [purchase('2026-03-02', '1.000', '30.00'), purchase('2026-03-03', '1.000', '60.00', stores[1], bread),
    purchase('2026-03-04', '1.000', '10.00', stores[1], bread)])
  const categories = page.locator('section, .panel').filter({ has: page.getByRole('heading', { name: 'Spending by category' }) }).last()
  await expect(categories.getByRole('listitem')).toHaveText([/Bakery.*R\$ 70,00 \(70%\)/, /Dairy, Eggs & Deli.*R\$ 30,00 \(30%\)/])
  const markets = page.locator('.panel').filter({ has: page.getByRole('heading', { name: 'Spending by market' }) })
  await expect(markets.getByRole('listitem')).toHaveCount(2)
  await expect(markets.getByRole('listitem').first()).toContainText('R$ 70,00 (70%)')
  await expect(page.locator('.insight-card').filter({ hasText: 'Top category' })).toContainText('Bakery')
  await expect(page.locator('.insight-card').filter({ hasText: 'Most bought product' })).toContainText('Bread')
  await expect(page.locator('.insight-card').filter({ hasText: 'Most used market' })).toContainText('2 purchases')
})

test('lists price trends and products above usual, with empty texts', async ({ page }) => {
  await open(page, [purchase('2026-01-10', '2.000', '10.00'), purchase('2026-02-10', '2.000', '10.00'), purchase('2026-03-10', '4.000', '12.00')])
  const trends = page.locator('.panel').filter({ has: page.getByRole('heading', { name: 'Price trends' }) })
  await expect(trends.getByRole('listitem')).toContainText('Milk')
  await expect(trends.getByRole('listitem')).toContainText('+20% increased')
  const above = page.locator('.panel').filter({ has: page.getByRole('heading', { name: 'Bought above usual' }) })
  await expect(above.getByRole('listitem')).toContainText('4 litro')
  await expect(above.getByRole('listitem')).toContainText('Usual: 2 litro per month')
  await page.getByRole('button', { name: 'Previous month' }).click()
  await expect(page.getByText('Nothing above your usual.')).toBeVisible()
  await expect(page.getByText('No price changes to show.')).toHaveCount(0)
  await page.getByRole('button', { name: 'Previous month' }).click()
  await expect(page.getByText('No price changes to show.')).toBeVisible()
})

test('fits a 360 px screen with 44 px targets and never writes', async ({ page }) => {
  const writes = await open(page, [purchase('2026-02-10', '2.000', '10.00'), purchase('2026-03-10', '4.000', '12.00', stores[1])])
  await expect(page.getByRole('heading', { name: 'Spending by market' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  for (const name of ['Previous month', 'Next month']) {
    const box = await page.getByRole('button', { name }).boundingBox()
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(44)
  }
  expect(writes).toEqual([])
})

test('asks to sign in again on 401 and does not claim an empty history', async ({ page }) => {
  await open(page, 401)
  await expect(page.getByText('Please sign in again.').first()).toBeVisible()
  await expect(page.getByText('No purchases yet.')).toHaveCount(0)
})

test('without a family, Insights is not a link', async ({ page }) => {
  await page.route('**/actuator/health', (route) => route.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (route) => route.fulfill({ json: { id: 'user', email: 'person@example.com' } }))
  await page.route('**/families/me', (route) => route.fulfill({ status: 404, json: { code: 'FAMILY_NOT_FOUND' } }))
  await page.goto('/#insights')
  const navigation = page.getByRole('navigation', { name: 'Main navigation' })
  await expect(navigation.getByText('Insights', { exact: true })).toHaveAttribute('aria-disabled', 'true')
  await expect(navigation.getByRole('link', { name: 'Insights', exact: true })).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Insights', level: 1 })).toHaveCount(0)
})
