import { expect, test, type Page } from '@playwright/test'
import { noHorizontalScroll, setupCalendar, type MockBill, type MockEvent, type MockSpecial } from './calendar-support'
import { openShopping } from './helpers'

// Feature 053: Dashboard, lista de compras e agenda no estilo aconchegante.

const SP_NOON = new Date('2026-12-13T15:00:00Z')
const member = (n: number, name = `Person ${n}`) => ({ id: `00000000-0000-4000-8000-0000000004${String(n).padStart(2, '0')}`, name, responsible: false, primary: false, gender: 'UNSPECIFIED' })
const timed: MockEvent = { id: 'e1', title: 'Dentist', allDay: false, start: '2026-12-13T14:00:00-03:00', end: '2026-12-13T15:00:00-03:00' }
const birthday: MockSpecial = { date: '2026-12-14', kind: 'BIRTHDAY', title: 'Ana birthday' }
const holiday: MockSpecial = { date: '2026-12-13', kind: 'HOLIDAY', title: 'Family day' }
const rent: MockBill = { id: 'b1', name: 'Rent', dueDay: 14 }

type DashboardOptions = {
  events?: MockEvent[]
  special?: MockSpecial[]
  bills?: MockBill[]
  members?: unknown
  membersStatus?: number
  eventsStatus?: number
  specialStatus?: number
  billsStatus?: number
  now?: Date
}

async function openDashboard(page: Page, options: DashboardOptions = {}) {
  await setupCalendar(page)
  await page.clock.setFixedTime(options.now ?? SP_NOON)
  await page.route('**/families/me/pantry', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/members', (r) => options.membersStatus
    ? r.fulfill({ status: options.membersStatus, json: { error: 'Could not load members.' } }) : r.fulfill({ json: options.members ?? [] }))
  await page.route('**/families/me/calendar/events**', (r) => options.eventsStatus
    ? r.fulfill({ status: options.eventsStatus, body: '' }) : r.fulfill({ json: (options.events ?? []).map((event) => ({ description: '', done: false, ...event })) }))
  await page.route('**/families/me/calendar/special-dates**', (r) => options.specialStatus
    ? r.fulfill({ status: options.specialStatus, body: '' }) : r.fulfill({ json: options.special ?? [] }))
  await page.route('**/families/me/bill-reminders', (r) => options.billsStatus
    ? r.fulfill({ status: options.billsStatus, body: '' }) : r.fulfill({ json: options.bills ?? [] }))
  await page.goto('/')
}

const today = (page: Page) => page.locator('.dashboard-today')
const heading = (page: Page) => page.getByRole('heading', { level: 1 })

test.describe('greeting', () => {
  for (const [hour, text, emoji] of [[8, 'Good morning', '☀️'], [14, 'Good afternoon', '🌤️'], [22, 'Good evening', '🌙'], [3, 'Good evening', '🌙']] as const) {
    test(`says "${text}" at ${hour}h with the date, without a name`, async ({ page }) => {
      await openDashboard(page, { now: new Date(2026, 11, 13, hour, 0) })
      await expect(heading(page)).toHaveText(`${text} ${emoji}`)
      await expect(page.getByText('Sunday, December 13')).toBeVisible()
      await expect(page.getByText('person@example.com').first()).toBeHidden()
    })
  }

  test('speaks Portuguese by default', async ({ page }) => {
    await page.context().addInitScript(() => window.localStorage.setItem('oraculum.language', 'pt'))
    await openDashboard(page, { now: new Date(2026, 11, 13, 8, 0), special: [holiday] })
    await expect(heading(page)).toHaveText('Bom dia ☀️')
    await expect(page.getByRole('heading', { name: 'Hoje', exact: false, level: 2 })).toBeVisible()
  })
})

test.describe('family row', () => {
  test('a family of 8 keeps each avatar between reloads and never scrolls the page', async ({ page }) => {
    const members = Array.from({ length: 8 }, (_, index) => member(index + 1, index === 0 ? 'A very long member name that must not break the layout' : undefined))
    await openDashboard(page, { members })
    const faces = page.locator('.avatar-face')
    await expect(faces).toHaveCount(8)
    const first = await faces.allTextContents()
    expect(await noHorizontalScroll(page)).toBe(true)
    await page.reload()
    await expect(faces).toHaveCount(8)
    expect(await faces.allTextContents()).toEqual(first)
    await expect(page.getByRole('list', { name: 'Family members' }).getByText('Person 8')).toBeVisible()
  })

  test('a family of one shows a single avatar', async ({ page }) => {
    await openDashboard(page, { members: [member(1, 'Rafa')] })
    await expect(page.locator('.avatar-face')).toHaveCount(1)
    await expect(page.getByText('Rafa', { exact: true })).toBeVisible()
  })

  test('no members: no row at all', async ({ page }) => {
    await openDashboard(page, { members: [] })
    await expect(page.getByText('Nothing in the next 3 days.')).toBeVisible()
    await expect(page.getByRole('list', { name: 'Family members' })).toHaveCount(0)
  })

  test('shows Loading... while reading and an error with Try again only for the row', async ({ page }) => {
    let calls = 0
    await openDashboard(page)
    await page.route('**/families/me/members', async (route) => {
      calls += 1
      // A leitura 1 é a do app ao abrir; a 2 é a da fileira do Dashboard.
      if (calls === 1) return route.fulfill({ json: [] })
      if (calls === 2) {
        await new Promise((resolve) => setTimeout(resolve, 700))
        return route.fulfill({ status: 500, json: { error: 'Could not load members.' } })
      }
      return route.fulfill({ json: [member(1, 'Rafa')] })
    })
    await page.reload()
    await expect(page.locator('.application-content > p[role="status"]')).toHaveText('Loading...')
    await expect(page.getByText('Could not load members.')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Try again' })).toHaveCount(1)
    await expect(page.getByText('Items on list')).toBeVisible()
    await page.getByRole('button', { name: 'Try again' }).click()
    await expect(page.getByText('Rafa', { exact: true })).toBeVisible()
  })
})

test.describe('four cards', () => {
  test('have emoji, big number and short line, with no overflow at 360 px', async ({ page }) => {
    await openDashboard(page)
    await expect(page.locator('.stat-card')).toHaveCount(4)
    await expect(page.locator('.stat-emoji')).toHaveText(['📅', '🛒', '🥫', '💰'])
    expect(await noHorizontalScroll(page)).toBe(true)
  })
})

test.describe('Today and next events', () => {
  const next = (page: Page) => page.locator('.dashboard-events')

  test('lists only today in "Today" and the rest below, with emoji and no repetition', async ({ page }) => {
    await openDashboard(page, { events: [timed], special: [holiday, birthday], bills: [rent] })
    const items = today(page).getByRole('listitem')
    await expect(items).toHaveCount(2)
    await expect(items.nth(0)).toContainText('🎉Family day')
    await expect(items.nth(1)).toContainText('📌Dentist14:00')
    const upcoming = next(page).getByRole('listitem')
    await expect(upcoming).toHaveCount(2)
    await expect(upcoming.nth(0)).toContainText('🎂Ana birthdayTomorrow')
    await expect(upcoming.nth(1)).toContainText('💡RentTomorrow')
    await expect(upcoming.nth(0)).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
    expect(await noHorizontalScroll(page)).toBe(true)
  })

  test('shows the chosen emoji of an event and the pin without one (059)', async ({ page }) => {
    await openDashboard(page, { events: [{ ...timed, id: 'vaccine', title: 'Vaccine', emoji: '💉' }, { ...timed, id: 'plain', title: 'Plain', emoji: '' }] })
    const items = today(page).getByRole('listitem')
    await expect(items).toHaveCount(2)
    await expect(items.filter({ hasText: 'Vaccine' })).toContainText('💉Vaccine')
    await expect(items.filter({ hasText: 'Plain' })).toContainText('📌Plain')
  })

  test('shows tomorrow across the month turn', async ({ page }) => {
    await openDashboard(page, {
      now: new Date('2026-12-31T15:00:00Z'),
      special: [{ date: '2027-01-01', kind: 'HOLIDAY', title: 'New Year' }], bills: [{ id: 'b2', name: 'Condo', dueDay: 1 }],
    })
    const items = next(page).getByRole('listitem')
    await expect(items).toHaveCount(2)
    await expect(items.first()).toContainText('CondoTomorrow')
    await expect(items.last()).toContainText('New YearTomorrow')
  })

  test('has no "Today" without items today, and each period has its own empty state', async ({ page }) => {
    await openDashboard(page)
    await expect(next(page).getByText('Nothing in the next 3 days.')).toBeVisible()
    await expect(today(page)).toHaveCount(0)
    const soon = next(page).getByRole('button', { name: 'Next 3 days' })
    const later = next(page).getByRole('button', { name: 'Later' })
    await expect(soon).toHaveAttribute('aria-pressed', 'true')
    await later.click()
    await expect(later).toHaveAttribute('aria-pressed', 'true')
    await expect(soon).toHaveAttribute('aria-pressed', 'false')
    await expect(next(page).getByText('Nothing later, up to 30 days.')).toBeVisible()
  })

  test('"Later" shows from the 4th day on, with pages of 20 that restart when the period changes', async ({ page }) => {
    const on = (day: number, prefix: string, count: number) => Array.from({ length: count }, (_, n) => ({ ...timed, id: `${prefix}${n}`,
      title: `${prefix} ${String(n).padStart(2, '0')}`, start: `2026-12-${day}T10:00:00-03:00`, end: `2026-12-${day}T11:00:00-03:00` }))
    // "Next 3 days" também tem 2 páginas: com 1 só, o ajuste ao encolher já voltaria à página 1 sem o resetKey.
    await openDashboard(page, { events: [...on(14, 'Soon', 21), ...on(20, 'Later', 25)] })
    await expect(next(page).getByRole('listitem')).toHaveCount(20)
    await next(page).getByRole('button', { name: 'Later' }).click()
    await expect(next(page).getByRole('listitem')).toHaveCount(20)
    await next(page).getByRole('button', { name: 'Next page' }).click()
    await expect(next(page).getByRole('listitem')).toHaveCount(5)
    await next(page).getByRole('button', { name: 'Next 3 days' }).click()
    await expect(next(page).getByRole('listitem')).toHaveCount(20)
    await next(page).getByRole('button', { name: 'Later' }).click()
    await expect(next(page).getByRole('listitem')).toHaveCount(20)
    expect(await noHorizontalScroll(page)).toBe(true)
  })

  test('a failure reading the events shows the error with Try again, never only the empty state', async ({ page }) => {
    await openDashboard(page, { special: [holiday], eventsStatus: 500, billsStatus: 500 })
    await expect(today(page).getByRole('listitem')).toHaveCount(1)
    await expect(next(page).getByRole('alert')).toBeVisible()
    await expect(next(page).getByRole('button', { name: 'Try again' })).toBeVisible()
    await expect(next(page).getByText('Nothing in the next 3 days.')).toHaveCount(0)
  })

  for (const [status, text] of [[404, 'Google Calendar is not connected.'], [409, 'Reconnect Google Calendar to see events.']] as const) {
    test(`shows the notice and the other items when the calendar answers ${status}`, async ({ page }) => {
      await openDashboard(page, { special: [birthday], eventsStatus: status })
      await expect(next(page).getByRole('status').filter({ hasText: text })).toBeVisible()
      await expect(next(page).getByRole('listitem')).toHaveCount(1)
    })
  }

  test('fails as a whole only when every source fails, with Try again', async ({ page }) => {
    await openDashboard(page, { eventsStatus: 500, specialStatus: 500, billsStatus: 500 })
    await expect(next(page).getByRole('alert')).toBeVisible()
    await expect(next(page).getByRole('button', { name: 'Try again' })).toBeVisible()
    await expect(today(page)).toHaveCount(0)
  })
})

test.describe('shopping list progress', () => {
  type Item = { id: string; productId: string; name: string; category: string; unit: string; status: string; fixed: boolean }
  const item = (n: number, status: string, category = 'dairy_eggs_deli'): Item => ({
    id: `b4044342-d9f1-4291-b839-5aa9a476d10${n}`, productId: `a4044342-d9f1-4291-b839-5aa9a476d10${n}`,
    name: `Item ${n}`, category, unit: 'unidade', status, fixed: false,
  })

  async function openList(page: Page, items: Item[]) {
    await setupCalendar(page)
    await page.route('**/families/me/shopping-list', (r) => r.fulfill({ json: items }))
    await page.goto('/')
    await openShopping(page, 'Shopping list')
  }

  test('0% with nothing in the cart', async ({ page }) => {
    await openList(page, [item(1, 'necessary'), item(2, 'necessary')])
    await expect(page.getByText('0 of 2 in the cart')).toBeVisible()
    await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0')
    await expect(page.getByText('All set!')).toHaveCount(0)
  })

  test('partial progress, with rows that carry only the name', async ({ page }) => {
    await openList(page, [item(1, 'completed'), item(2, 'necessary', 'produce'), item(3, 'necessary', 'bakery'), item(4, 'necessary', 'pet')])
    await expect(page.getByText('1 of 4 in the cart')).toBeVisible()
    await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '25')
    await expect(page.locator('#shopping-list .product-thumb')).toHaveCount(0)
    expect(await noHorizontalScroll(page)).toBe(true)
  })

  test('shows "All set!" when everything is in the cart', async ({ page }) => {
    await openList(page, [item(1, 'completed'), item(2, 'completed')])
    await expect(page.getByText('2 of 2 in the cart')).toBeVisible()
    await expect(page.getByRole('status').filter({ hasText: 'All set!' })).toBeVisible()
    await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100')
  })
})

test.describe('calendar emojis and Coming up', () => {
  const event = (id: string, title: string, day: string): MockEvent => ({ id, title, allDay: false, start: `${day}T10:00:00-03:00`, end: `${day}T11:00:00-03:00` })
  const upcoming = (page: Page) => page.getByRole('region', { name: 'Coming up' })

  test('marks the days with the emoji of each type', async ({ page }) => {
    await setupCalendar(page, {
      events: { '2026-11-29': [event('e1', 'Dentist', '2026-12-15')] }, bills: [{ id: 'b1', name: 'Rent', dueDay: 16 }],
      special: { '2026-11-29': [{ date: '2026-12-17', kind: 'BIRTHDAY', title: 'Ana' }, { date: '2026-12-25', kind: 'HOLIDAY', title: 'Christmas', emoji: '🎄' }] },
    })
    await page.goto('/#calendar')
    await expect(page.getByRole('button', { name: /^15 December 2026/ })).toContainText('📌')
    await expect(page.getByRole('button', { name: /^16 December 2026/ })).toContainText('💡')
    await expect(page.getByRole('button', { name: /^17 December 2026/ })).toContainText('🎂')
    await expect(page.getByRole('button', { name: /^25 December 2026/ })).toContainText('🎄')
  })

  test('lists at most 5 upcoming items from today on', async ({ page }) => {
    await setupCalendar(page, {
      events: { '2026-11-29': [
        event('e0', 'Past', '2026-12-01'), event('e1', 'One', '2026-12-14'), event('e2', 'Two', '2026-12-15'),
        event('e3', 'Three', '2026-12-16'), event('e4', 'Four', '2026-12-17'),
      ] },
      special: { '2026-11-29': [{ date: '2026-12-25', kind: 'HOLIDAY', title: 'Christmas' }] },
      bills: [{ id: 'b1', name: 'Rent', dueDay: 20 }],
    })
    await page.goto('/#calendar')
    const items = upcoming(page).getByRole('listitem')
    await expect(items).toHaveCount(5)
    await expect(items.first()).toContainText('One')
    await expect(upcoming(page)).not.toContainText('Past')
    await expect(upcoming(page)).not.toContainText('Christmas')
    expect(await noHorizontalScroll(page)).toBe(true)
  })

  test('has fewer than 5 near the end of the data and an empty state without items', async ({ page }) => {
    await setupCalendar(page, { events: { '2026-11-29': [event('e1', 'Only one', '2026-12-20')] } })
    await page.goto('/#calendar')
    await expect(upcoming(page).getByRole('listitem')).toHaveCount(1)
  })

  test('shows a short empty state', async ({ page }) => {
    await setupCalendar(page)
    await page.goto('/#calendar')
    await expect(upcoming(page)).toContainText('Nothing coming up this month')
  })
})
