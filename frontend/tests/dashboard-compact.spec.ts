import { applyLanguage } from '../src/i18n/currentLanguage'
import { expect, test, type Page } from '@playwright/test'
import { calendarHash } from '../src/services/agenda'
import { withSummary } from './helpers'
import type { Purchase } from '../src/types/purchase'

applyLanguage('en')

const store = { id: '00000000-0000-4000-8000-000000000001', name: 'Market' }
const product = { id: '00000000-0000-4000-8000-000000000010', name: 'Milk', category: 'dairy_eggs_deli', unit: 'litro' }
const purchase = (date: string, price: string) =>
  withSummary({ id: crypto.randomUUID(), date, store, items: [{ product, quantity: '1.000', unitPrice: price }] }) as Purchase
const event = (id: string, title: string, start: string, end: string, allDay = false) => ({ id, title, allDay, start, end, description: '', done: false })
const NOW = new Date('2026-12-13T15:00:00Z')

const events = [
  event('a b/1', 'Dentist', '2026-12-13T14:00:00-03:00', '2026-12-13T15:00:00-03:00'),
  event('4', 'Ongoing', '2026-12-11', '2026-12-16', true),
  event('5', 'Class', '2026-12-15T09:00:00-03:00', '2026-12-15T10:00:00-03:00'),
]
const specials = [
  { date: '2026-12-13', kind: 'HOLIDAY', title: 'Family day' },
  { date: '2026-12-13', kind: 'BIRTHDAY', title: 'Ana birthday' },
  { date: '2026-12-25', kind: 'HOLIDAY', title: 'Christmas' },
]

type Setup = { connected?: boolean; reconnect?: boolean; purchasesFail?: boolean }

async function setup(page: Page, options: Setup = {}) {
  const connected = options.connected !== false
  await page.clock.setFixedTime(NOW)
  await page.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (r) => r.fulfill({ json: { id: 'user', email: 'person@example.com' } }))
  await page.route('**/families/me', (r) => r.fulfill({ json: { id: 'family', name: 'Silva' } }))
  await page.route('**/families/me/members', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/users', (r) => r.fulfill({ json: [{ email: 'person@example.com' }] }))
  await page.route('**/families/me/invitations/active', (r) => r.fulfill({ json: { invitation: null } }))
  await page.route('**/families/me/products', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/stores', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list/suggestions', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/calendar', (r) => r.fulfill({ json: { connected, reconnectRequired: options.reconnect === true, notShared: [] } }))
  await page.route('**/families/me/calendar/events?*', (r) => options.reconnect ? r.fulfill({ status: 409, json: { code: 'CALENDAR_RECONNECT_REQUIRED' } })
    : connected ? r.fulfill({ json: events }) : r.fulfill({ status: 404, json: { code: 'CALENDAR_NOT_CONNECTED' } }))
  await page.route('**/families/me/calendar/special-dates?*', (r) => r.fulfill({ json: specials }))
  await page.route('**/families/me/bill-reminders', (r) => r.fulfill({ json: [{ id: 'bill1', name: 'Rent', dueDay: 13 }] }))
  await page.route('**/families/me/shopping-list', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/pantry', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/purchases', (r) => options.purchasesFail
    ? r.fulfill({ status: 500, body: '' }) : r.fulfill({ json: [purchase('2026-12-05', '123456.78')] }))
}

/**
 * Limite de altura do cartão em px, abaixo do que foi medido antes da 065 (T001):
 * antes, 103 (2 por 2, 360 px) e 141 (quatro colunas, 1440 px); depois, 81 e 95.
 */
const MAX_HEIGHT = { 360: 90, 1440: 105 }

for (const width of [360, 1440] as const) {
  test(`summary cards are compact at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await setup(page)
    await page.goto('/')
    const cards = page.locator('.dashboard-cards .stat-card')
    await expect(cards.filter({ hasText: 'R$' })).toHaveCount(1)
    const heights = await cards.evaluateAll((list) => list.map((card) => Math.round(card.getBoundingClientRect().height)))
    for (const height of heights) expect(height).toBeLessThanOrEqual(MAX_HEIGHT[width])
  })
}

for (const width of [360, 1440] as const) {
  test(`a card that failed to load stays compact at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await setup(page, { purchasesFail: true })
    await page.goto('/')
    const cards = page.locator('.dashboard-cards .stat-card')
    const retry = cards.getByRole('button', { name: 'Try again' })
    await expect(retry).toBeVisible()
    await expect(cards.getByRole('alert')).toHaveText('Could not load purchases.')
    expect((await retry.boundingBox())!.height).toBeGreaterThanOrEqual(44)
    const heights = await cards.evaluateAll((list) => list.map((card) => Math.round(card.getBoundingClientRect().height)))
    for (const height of heights) expect(height).toBeLessThanOrEqual(MAX_HEIGHT[width])
  })
}

for (const language of ['pt', 'en']) {
  for (const theme of ['light', 'dark']) {
    for (const width of [360, 768, 1024, 1440]) {
      test(`cards keep words and values whole at ${width}px, ${language}, ${theme}`, async ({ page }) => {
        await page.addInitScript(([lang, mode]) => {
          window.localStorage.setItem('oraculum.language', lang)
          window.localStorage.setItem('oraculum.theme', mode)
        }, [language, theme])
        await page.setViewportSize({ width, height: 800 })
        await setup(page)
        await page.goto('/')
        const cards = page.locator('.dashboard-cards .stat-card')
        await expect(cards.filter({ hasText: 'R$' })).toHaveCount(1)
        const boxes = await cards.evaluateAll((list) => list.map((card) => card.getBoundingClientRect().toJSON() as DOMRect))
        // Duas colunas abaixo de 1024 px, quatro a partir dele.
        const columns = new Set(boxes.map((box) => Math.round(box.x))).size
        expect(columns).toBe(width < 1024 ? 2 : 4)
        const state = await cards.evaluateAll((list) => list.map((card) => ({
          overflow: card.scrollWidth > card.clientWidth,
          // Uma palavra quebrada no meio faria o título ocupar mais linhas que palavras.
          brokenTitle: (() => {
            const title = card.querySelector('.stat-title') as HTMLElement
            const range = document.createRange()
            range.selectNodeContents(title)
            const longest = Math.max(...title.textContent!.split(/\s+/).map((word) => word.length))
            return longest > 0 && range.getClientRects().length > title.textContent!.split(/\s+/).length
          })(),
          valueWraps: (() => {
            const value = card.querySelector('.stat-value') as HTMLElement | null
            return value ? value.getBoundingClientRect().height > parseFloat(getComputedStyle(value).lineHeight) * 1.2 : false
          })(),
        })))
        for (const card of state) {
          expect(card.overflow).toBe(false)
          expect(card.brokenTitle).toBe(false)
          expect(card.valueWraps).toBe(false)
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
      })
    }
  }
}

test('calendarHash carries the day and, for events only, the encoded id', () => {
  const base = { title: 'x', day: '2026-12-13' }
  expect(calendarHash({ ...base, kind: 'event', id: 'a b/1' })).toBe('#calendar?day=2026-12-13&event=a%20b%2F1')
  expect(calendarHash({ ...base, kind: 'holiday', id: 'holiday-2026-12-13-x' })).toBe('#calendar?day=2026-12-13')
  expect(calendarHash({ ...base, kind: 'birthday', id: 'b' })).toBe('#calendar?day=2026-12-13')
  expect(calendarHash({ ...base, kind: 'bill', id: 'c-2026-12-13' })).toBe('#calendar?day=2026-12-13')
})

test('every row is a link to its day: tap opens the calendar window, back returns', async ({ page }) => {
  await setup(page)
  await page.goto('/')
  const rows = page.locator('.dashboard-today .agenda-link')
  await expect(rows).toHaveCount(5)
  for (const row of await rows.all()) {
    expect((await row.boundingBox())!.height).toBeGreaterThanOrEqual(44)
    await expect(row.locator('.agenda-chevron')).toHaveText('›')
    await expect(row.locator('.agenda-chevron')).toHaveAttribute('aria-hidden', 'true')
  }
  await expect(page.locator('.dashboard-today').getByRole('link', { name: /Dentist/ })).toHaveAttribute('href', '#calendar?day=2026-12-13&event=a%20b%2F1')
  await expect(page.locator('.dashboard-today').getByRole('link', { name: /Family day/ })).toHaveAttribute('href', '#calendar?day=2026-12-13')
  await expect(page.locator('.dashboard-today').getByRole('link', { name: /Ana birthday/ })).toHaveAttribute('href', '#calendar?day=2026-12-13')
  await expect(page.locator('.dashboard-today').getByRole('link', { name: /Rent/ })).toHaveAttribute('href', '#calendar?day=2026-12-13')
  // Multidia em andamento abre em hoje.
  await expect(page.locator('.dashboard-today').getByRole('link', { name: /Ongoing/ })).toHaveAttribute('href', '#calendar?day=2026-12-13&event=4')
  await page.locator('.dashboard-today').getByRole('link', { name: /Dentist/ }).click()
  await expect(page).toHaveURL(/#calendar/)
  await expect(page.getByRole('dialog')).toBeVisible()
  // O primeiro voltar fecha a janela do dia (060); o segundo leva ao Dashboard.
  await page.goBack()
  await expect(page.getByRole('dialog')).toBeHidden()
  await page.goBack()
  await expect(page.getByRole('heading', { level: 1, name: /^Good/ })).toBeVisible()
})

test('next events link to their day and Ctrl click keeps the dashboard', async ({ page }) => {
  await setup(page)
  await page.goto('/')
  const next = page.locator('.dashboard-events .agenda-link')
  await expect(next.first()).toBeVisible()
  await page.getByRole('button', { name: 'Later' }).click()
  await expect(page.locator('.dashboard-events').getByRole('link', { name: /Christmas/ })).toHaveAttribute('href', '#calendar?day=2026-12-25')
  await page.getByRole('button', { name: 'Next 3 days' }).click()
  const class_ = page.locator('.dashboard-events').getByRole('link', { name: /Class/ })
  await expect(class_).toHaveAttribute('href', '#calendar?day=2026-12-15&event=5')
  await class_.click({ modifiers: ['Control'] })
  await expect(page).not.toHaveURL(/#calendar/)
  await expect(page.getByRole('heading', { level: 1, name: /^Good/ })).toBeVisible()
})

test('keyboard Enter on a row opens the calendar', async ({ page }) => {
  await setup(page)
  await page.goto('/')
  await page.locator('.dashboard-today').getByRole('link', { name: /Family day/ }).focus()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/#calendar/)
  await expect(page.getByRole('dialog')).toBeVisible()
})

test('with Google disconnected the window still opens with holidays', async ({ page }) => {
  await setup(page, { connected: false })
  await page.goto('/')
  await page.locator('.dashboard-today').getByRole('link', { name: /Family day/ }).click()
  await expect(page).toHaveURL(/#calendar/)
  await expect(page.getByRole('dialog')).toBeVisible()
  await expect(page.getByRole('dialog')).toContainText('Family day')
})

test('"Coming up" in the calendar has no link: its rows are buttons that open the day (FR-005, 066)', async ({ page }) => {
  await setup(page)
  await page.goto('/#calendar')
  const upcoming = page.locator('.calendar-upcoming')
  await expect(upcoming.locator('.agenda-item').first()).toBeVisible()
  await expect(upcoming.locator('a')).toHaveCount(0)
  await expect(upcoming.locator('.agenda-button').first()).toBeVisible()
})

test('with Google to reconnect the day window still opens with holidays, birthdays and bills', async ({ page }) => {
  await setup(page, { reconnect: true })
  await page.goto('/')
  await expect(page.locator('.dashboard-today .agenda-link')).toHaveCount(3)
  await page.locator('.dashboard-today').getByRole('link', { name: /Rent/ }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await expect(dialog).toContainText('Family day')
  await expect(dialog).toContainText('Ana birthday')
  await expect(dialog).toContainText('Rent')
})
