import { applyLanguage } from '../src/i18n/currentLanguage'
import { expect, test, type Page, type Route } from '@playwright/test'
import { withSummary } from './helpers'
import type { Purchase } from '../src/types/purchase'

// Feature 044: estes testes rodam fora do navegador; o padrão ali é pt, e os textos esperados estão em inglês.
applyLanguage('en')

const store = { id: '00000000-0000-4000-8000-000000000001', name: 'Market' }
const product = { id: '00000000-0000-4000-8000-000000000010', name: 'Milk', category: 'dairy_eggs_deli', unit: 'litro' }
const purchase = (date: string, price: string) =>
  withSummary({ id: crypto.randomUUID(), date, store, items: [{ product, quantity: '1.000', unitPrice: price }] }) as Purchase

const listItem = (n: number, status: string) => ({
  id: `00000000-0000-4000-8000-0000000001${String(n).padStart(2, '0')}`,
  productId: `00000000-0000-4000-8000-0000000002${String(n).padStart(2, '0')}`,
  name: `Item ${n}`, category: 'bakery', unit: 'unidade', status, fixed: false,
})
const pantryItem = (n: number, status: string) => ({
  productId: `00000000-0000-4000-8000-0000000003${String(n).padStart(2, '0')}`,
  name: `Product ${n}`, category: 'bakery', unit: 'unidade', status, adjusted: false, lastPurchaseDate: '2026-12-01',
})
const event = (id: string, title: string, start: string, end: string, allDay = false) => ({ id, title, allDay, start, end, description: '', done: false })

/** Hoje: 13/12/2026, 12:00 em America/Sao_Paulo. */
const NOW = new Date('2026-12-13T15:00:00Z')

type Handler = (route: Route) => Promise<void> | void
type Options = {
  family?: boolean
  events?: Handler
  list?: Handler
  pantry?: Handler
  purchases?: Handler
}

async function setup(page: Page, options: Options = {}) {
  const requests: string[] = []
  const eventQueries: string[] = []
  await page.clock.setFixedTime(NOW)
  await page.setViewportSize({ width: 360, height: 740 })
  await page.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (r) => r.fulfill({ json: { id: 'user', email: 'person@example.com' } }))
  await page.route('**/families/me', (r) => options.family === false
    ? r.fulfill({ status: 404, json: { error: 'No family.', code: 'FAMILY_NOT_FOUND' } })
    : r.fulfill({ json: { id: 'family', name: 'Silva' } }))
  await page.route('**/families/me/members', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/users', (r) => r.fulfill({ json: [{ email: 'person@example.com' }] }))
  await page.route('**/families/me/invitations/active', (r) => r.fulfill({ json: { invitation: null } }))
  await page.route('**/families/me/products', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/stores', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list/suggestions', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/calendar', (r) => { requests.push('calendar'); return r.fulfill({ json: { connected: true, reconnectRequired: false, notShared: [] } }) })
  await page.route('**/families/me/calendar/connect', (r) => { requests.push('connect'); return r.fulfill({ status: 500, body: '' }) })
  await page.route('**/families/me/calendar/events?*', (r) => {
    requests.push('events')
    eventQueries.push(new URL(r.request().url()).search)
    return options.events ? options.events(r) : r.fulfill({ json: [] })
  })
  await page.route('**/families/me/shopping-list', (r) => { requests.push('shopping-list'); return options.list ? options.list(r) : r.fulfill({ json: [] }) })
  await page.route('**/families/me/pantry', (r) => { requests.push('pantry'); return options.pantry ? options.pantry(r) : r.fulfill({ json: [] }) })
  await page.route('**/families/me/purchases', (r) => { requests.push('purchases'); return options.purchases ? options.purchases(r) : r.fulfill({ json: [] }) })
  return { requests, eventQueries }
}

const card = (page: Page, title: string) => page.locator('.stat-card', { hasText: title })
const noHorizontalScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)

const events = [
  event('1', 'Dentist', '2026-12-13T14:00:00-03:00', '2026-12-13T15:00:00-03:00'),
  event('2', 'School trip', '2026-12-14', '2026-12-15', true),
  event('3', 'Dinner', '2026-12-18T20:00:00-03:00', '2026-12-18T22:00:00-03:00'),
  event('4', 'Ongoing', '2026-12-11', '2026-12-16', true),
  event('5', 'Class', '2026-12-15T09:00:00-03:00', '2026-12-15T10:00:00-03:00'),
  event('6', 'Meeting', '2026-12-16T09:00:00-03:00', '2026-12-16T10:00:00-03:00'),
]
const purchases = [purchase('2026-11-10', '100.00'), purchase('2026-12-05', '150.00'), purchase('2026-12-06', '25.50')]

test('opens on the dashboard with the four values and the next events', async ({ page }) => {
  const { requests, eventQueries } = await setup(page, {
    events: (r) => r.fulfill({ json: events }),
    list: (r) => r.fulfill({ json: [listItem(1, 'necessary'), listItem(2, 'completed'), listItem(3, 'necessary')] }),
    pantry: (r) => r.fulfill({ json: [pantryItem(1, 'running_low'), pantryItem(2, 'out_of_stock'), pantryItem(3, 'in_stock')] }),
    purchases: (r) => r.fulfill({ json: purchases }),
  })
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1, name: /^Good (morning|afternoon|evening)/ })).toBeVisible()
  await expect(card(page, 'Upcoming events')).toContainText('6 events')
  await expect(card(page, 'Items on list')).toContainText('2 items')
  await expect(card(page, 'Running low')).toContainText('2 products')
  await expect(card(page, 'Running low')).toContainText('1 out of stock')
  await expect(card(page, 'Spent this month')).toContainText('R$ 175.50')
  await expect(card(page, 'Spent this month')).toContainText('+76% vs previous month')

  const today = page.locator('.dashboard-today').getByRole('listitem')
  await expect(today).toHaveCount(2)
  await expect(today.nth(0)).toContainText('Ongoing')
  await expect(today.nth(1)).toContainText('Dentist14:00')
  const next = page.locator('.dashboard-events').getByRole('listitem')
  await expect(next).toHaveCount(3)
  await expect(next.nth(0)).toContainText('School tripTomorrow')
  await expect(next.nth(1)).toContainText('Class15 Dec, 09:00')
  await expect(next.nth(2)).toContainText('Meeting16 Dec, 09:00')

  // O cartão (7 dias) e a agenda (hoje mais 30) leem o Calendar cada um.
  expect([...eventQueries].sort()).toEqual(['?from=2026-12-13&to=2026-12-20', '?from=2026-12-13&to=2027-01-13'])
  expect(requests.filter((name) => name === 'shopping-list')).toHaveLength(1)
  expect(requests.filter((name) => name === 'pantry')).toHaveLength(1)
  expect(requests.filter((name) => name === 'purchases')).toHaveLength(1)
  expect(requests.filter((name) => name === 'events')).toHaveLength(2)
  expect(requests).not.toContain('calendar')
  expect(requests).not.toContain('connect')
  expect(await noHorizontalScroll(page)).toBe(true)
})

test('the month total equals the one on Insights', async ({ page }) => {
  await setup(page, { purchases: (r) => r.fulfill({ json: purchases }) })
  await page.goto('/')
  const total = (await card(page, 'Spent this month').locator('.stat-value').textContent())?.trim()
  expect(total).toBe('R$ 175.50')
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Insights', exact: true }).click()
  await expect(page.locator('.insight-card', { hasText: 'Total spent' }).locator('.insight-value')).toHaveText(total!)
})

test('shows zeros and no variation without data', async ({ page }) => {
  await setup(page)
  await page.goto('/')
  await expect(card(page, 'Upcoming events')).toContainText('0 events')
  await expect(card(page, 'Items on list')).toContainText('0 items')
  await expect(card(page, 'Running low')).toContainText('0 products')
  await expect(card(page, 'Running low')).not.toContainText('out of stock')
  await expect(card(page, 'Spent this month')).toContainText('R$ 0.00')
  await expect(card(page, 'Spent this month')).not.toContainText('vs previous month')
  await expect(page.getByText('Nothing in the next 3 days.')).toBeVisible()
  await expect(page.locator('.dashboard-today')).toHaveCount(0)
})

test('a calendar that is not connected or needs reconnecting is not an error', async ({ page }) => {
  await setup(page, { events: (r) => r.fulfill({ status: 404, json: { code: 'CALENDAR_NOT_CONNECTED' } }) })
  await page.goto('/')
  await expect(card(page, 'Upcoming events')).toContainText('Not connected')
  await expect(page.getByRole('button', { name: 'Try again' })).toHaveCount(0)
  await expect(card(page, 'Upcoming events').getByRole('link')).toHaveAttribute('href', '#calendar')
})

test('reconnect state on 409', async ({ page }) => {
  await setup(page, { events: (r) => r.fulfill({ status: 409, json: { code: 'CALENDAR_RECONNECT_REQUIRED' } }) })
  await page.goto('/')
  await expect(card(page, 'Upcoming events')).toContainText('Reconnect')
  await expect(page.getByRole('button', { name: 'Try again' })).toHaveCount(0)
})

test('one failing source keeps the others and Try again reloads only it', async ({ page }) => {
  let pantryCalls = 0
  const { requests } = await setup(page, {
    list: (r) => r.fulfill({ json: [listItem(1, 'necessary')] }),
    pantry: (r) => {
      pantryCalls++
      return pantryCalls === 1 ? r.fulfill({ status: 500, body: '' }) : r.fulfill({ json: [pantryItem(1, 'running_low')] })
    },
    purchases: (r) => r.fulfill({ json: purchases }),
  })
  await page.goto('/')
  await expect(card(page, 'Running low')).toContainText('Could not load pantry.')
  await expect(card(page, 'Items on list')).toContainText('1 item')
  await expect(card(page, 'Spent this month')).toContainText('R$ 175.50')
  await expect(page.getByRole('button', { name: 'Try again' })).toHaveCount(1)

  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(card(page, 'Running low')).toContainText('1 product')
  expect(requests.filter((name) => name === 'pantry')).toHaveLength(2)
  expect(requests.filter((name) => name === 'shopping-list')).toHaveLength(1)
  expect(requests.filter((name) => name === 'purchases')).toHaveLength(1)
  expect(requests.filter((name) => name === 'events')).toHaveLength(2)
})

test('the cards and View calendar lead to their screens', async ({ page }) => {
  await setup(page)
  const targets: [string, string, string][] = [
    ['Upcoming events', 'Calendar', '#calendar'],
    ['Items on list', 'Shopping', '#shopping-list'],
    ['Running low', 'Pantry', '#pantry'],
    ['Spent this month', 'Insights', '#insights'],
  ]
  for (const [title, heading, hash] of targets) {
    await page.goto('/')
    const link = card(page, title).getByRole('link')
    await expect(link).toHaveAttribute('href', hash)
    await link.click()
    await expect(page.getByRole('heading', { name: heading, level: 1 })).toBeVisible()
    expect(new URL(page.url()).hash).toBe(hash)
  }
  await page.goto('/')
  await page.getByRole('link', { name: 'View calendar' }).click()
  await expect(page.getByRole('heading', { name: 'Calendar', level: 1 })).toBeVisible()
})

test('the Dashboard menu item returns to the dashboard', async ({ page }) => {
  await setup(page)
  await page.goto('/#pantry')
  await expect(page.getByRole('heading', { name: 'Pantry', level: 1 })).toBeVisible()
  const menu = page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Dashboard', exact: true })
  await menu.click()
  await expect(page.getByRole('heading', { level: 1, name: /^Good (morning|afternoon|evening)/ })).toBeVisible()
  await expect(menu).toHaveAttribute('aria-current', 'page')
  expect(new URL(page.url()).hash).toBe('#dashboard')
})

test('a user without a family opens Family with the Dashboard disabled', async ({ page }) => {
  const { requests } = await setup(page, { family: false })
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Settings', level: 1 })).toBeVisible()
  await expect(page.getByRole('heading', { level: 1, name: /^Good (morning|afternoon|evening)/ })).toHaveCount(0)
  await expect(page.locator('.navigation-unavailable', { hasText: 'Dashboard' })).toHaveAttribute('aria-disabled', 'true')
  expect(requests).toEqual([])
})

test('fits 360 px with 44 px touch targets', async ({ page }) => {
  await setup(page, {
    events: (r) => r.fulfill({ json: events }),
    pantry: (r) => r.fulfill({ status: 500, body: '' }),
  })
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible()
  await expect(page.locator('.dashboard-events').getByRole('listitem')).toHaveCount(3)
  expect(await noHorizontalScroll(page)).toBe(true)
  for (const target of [...await page.locator('.dashboard-link').all(), page.getByRole('button', { name: 'Try again' }),
    ...await page.getByRole('group', { name: 'Period' }).getByRole('button').all(),
    page.getByRole('link', { name: 'View calendar' })]) {
    const box = await target.boundingBox()
    expect(box!.height).toBeGreaterThanOrEqual(44)
    expect(box!.width).toBeGreaterThanOrEqual(44)
  }
})
