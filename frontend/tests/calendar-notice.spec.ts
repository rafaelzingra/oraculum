import { expect, test, type Page } from '@playwright/test'
import { viewFromHash } from '../src/layout/Layouts'
import { calendarDestination } from '../src/services/calendarDates'
import {
  connected, dayButton, dayDialog, disconnected, noHorizontalScroll, openDay, setupCalendar, type MockEvent, type MockStatus,
} from './calendar-support'

// Feature 060: o aviso do sino abre a janela do dia (057). Hoje é 13/12/2026; a grade de dezembro começa em 29/11.
const GRID = '2026-11-29'
const timed = (id: string, title: string, description: string): MockEvent => ({
  id, title, allDay: false, start: '2026-12-17T10:00:00-03:00', end: '2026-12-17T11:00:00-03:00', description,
})
const market = timed('market@google/1', 'Market', 'Buy the Christmas turkey')
const dentist: MockEvent = { ...timed('dentist', 'Dentist', 'Bring the exams'), start: '2026-12-17T08:00:00-03:00', end: '2026-12-17T09:00:00-03:00' }
const special = [{ date: '2026-12-17', kind: 'HOLIDAY' as const, title: 'Local holiday' }]
const bills = [{ id: 'rent', name: 'Rent', dueDay: 17 }]

type Options = {
  status?: MockStatus
  /** Compromissos que o sino lê. */
  notices?: MockEvent[]
  /** Compromissos da leitura do mês, ou o status HTTP da falha. */
  month?: MockEvent[] | number | (() => MockEvent[] | number | Promise<MockEvent[]>)
  special?: typeof special
  bills?: typeof bills
}

async function setup(page: Page, options: Options = {}) {
  const notices = options.notices ?? [dentist, market]
  const month = options.month ?? notices
  const mock = await setupCalendar(page, {
    status: options.status,
    bills: options.bills,
    onSpecialDates: (route) => route.fulfill({ json: options.special ?? [] }),
    onEvents: async (route) => {
      const grid = route.request().url().includes(`from=${GRID}`)
      const answer = grid ? (typeof month === 'function' ? await month() : month) : notices
      if (options.status && !options.status.connected) return route.fulfill({ status: 404, json: {} })
      if (typeof answer === 'number') return route.fulfill({ status: answer, json: {} })
      return route.fulfill({ json: answer.map((item) => ({ description: '', done: false, ...item })) })
    },
  })
  await page.route('**/families/me/pantry', (r) => r.fulfill({ json: [] }))
  await page.route('**/users/me/notification-reads', (r) => (r.request().method() === 'PUT'
    ? r.fulfill({ status: 204 })
    : r.fulfill({ json: { keys: [] } })))
  return mock
}

const notice = (page: Page, name: RegExp) => page.getByRole('region', { name: 'Notifications' }).getByRole('link', { name })

async function tapNotice(page: Page, name: RegExp) {
  await page.getByRole('button', { name: /^Notifications, / }).click()
  await notice(page, name).click()
}

const summary = (page: Page, title: string) => dayDialog(page).getByRole('button', { name: new RegExp(`^${title},`) })

test('an event notice opens its day with that event expanded, and reload or back do not reopen it', async ({ page }) => {
  await setup(page)
  await page.goto('/#family')
  await page.getByRole('button', { name: /^Notifications, / }).click()
  await expect(notice(page, /Market/)).toContainText('Thu, 12/17 at 10:00')
  await notice(page, /Market/).click()
  await expect(dayDialog(page).getByRole('heading', { name: '17 December 2026' })).toBeVisible()
  await expect(summary(page, 'Market')).toHaveAttribute('aria-expanded', 'true')
  await expect(summary(page, 'Dentist')).toHaveAttribute('aria-expanded', 'false')
  await expect(dayDialog(page).getByText('Buy the Christmas turkey')).toBeInViewport()
  await expect(page).toHaveURL(/#calendar$/)
  expect(await noHorizontalScroll(page)).toBe(true)

  await page.keyboard.press('Escape')
  await expect(dayDialog(page)).toHaveCount(0)
  await expect(dayButton(page, '17 December 2026')).toBeFocused()
  await expect(dayButton(page, '17 December 2026')).toHaveAttribute('aria-pressed', 'true')

  // Fechar chama history.back(), que é assíncrono: recarregar antes de ele terminar aborta a navegação.
  const historyReturned = () => expect.poll(() => page.evaluate(() => window.history.state?.oraculumDay ?? false)).toBe(false)
  await historyReturned()

  // Reaberta pela grade, a janela é a da 057: nada vem aberto.
  await openDay(page, '17 December 2026')
  await expect(summary(page, 'Market')).toHaveAttribute('aria-expanded', 'false')
  await page.keyboard.press('Escape')
  await historyReturned()

  await page.reload()
  await expect(page.getByRole('heading', { name: 'December 2026', exact: true })).toBeVisible()
  await expect(dayDialog(page)).toHaveCount(0)
  await page.goBack()
  await expect(dayDialog(page)).toHaveCount(0)
})

test('already on the calendar in another month, the notice moves to the day; tapping twice works', async ({ page }) => {
  await setup(page)
  await page.goto('/#calendar')
  await page.getByRole('button', { name: 'Next month' }).click()
  await expect(page.getByRole('heading', { name: 'January 2027', exact: true })).toBeVisible()
  for (let round = 0; round < 2; round += 1) {
    await tapNotice(page, /Market/)
    await expect(summary(page, 'Market')).toHaveAttribute('aria-expanded', 'true')
    await expect(page).toHaveURL(/#calendar$/)
    await page.goBack()
    await expect(dayDialog(page)).toHaveCount(0)
    await expect(page.getByRole('heading', { name: 'December 2026', exact: true })).toBeVisible()
  }
})

test('with the calendar already open, the notice reads the month again without emptying the screen', async ({ page }) => {
  let reading: MockEvent[] | number | Promise<MockEvent[]> = 500
  await setup(page, { month: () => reading })
  await page.goto('/#calendar')
  await expect(page.getByText('Could not load events')).toBeVisible()

  // Erro antigo: relido ao receber o destino.
  reading = [dentist]
  await tapNotice(page, /Market/)
  await expect(summary(page, 'Dentist')).toBeVisible()
  await expect(dayDialog(page).locator('.message--error')).toHaveCount(0)
  await page.keyboard.press('Escape')

  // Compromisso novo: enquanto a leitura não volta, o que já havia continua na tela; depois ele vem aberto.
  let answer: (events: MockEvent[]) => void = () => {}
  reading = new Promise<MockEvent[]>((resolve) => { answer = resolve })
  await tapNotice(page, /Market/)
  await expect(summary(page, 'Dentist')).toBeVisible()
  await expect(dayDialog(page).getByText('Loading events...')).toHaveCount(0)
  answer([dentist, market])
  await expect(summary(page, 'Market')).toHaveAttribute('aria-expanded', 'true')
  await page.keyboard.press('Escape')

  // Releitura que falha: só o dia, com o erro, sem perder o que já havia.
  reading = 500
  await tapNotice(page, /Market/)
  await expect(dayDialog(page).getByText('Could not load events')).toBeVisible()
  await expect(summary(page, 'Market')).toHaveAttribute('aria-expanded', 'false')
})

for (const [how, close] of [
  ['the X', (page: Page) => dayDialog(page).getByRole('button', { name: 'Close' }).click()],
  ['Escape', (page: Page) => page.keyboard.press('Escape')],
  ['the backdrop', (page: Page) => page.mouse.click(10, 10)],
] as const) {
  test(`after closing by ${how}, the next "back" still closes the window`, async ({ page }) => {
    await setup(page)
    await page.goto('/#calendar')
    await openDay(page, '17 December 2026')
    await close(page)
    await expect(dayDialog(page)).toHaveCount(0)
    await expect.poll(() => page.evaluate(() => window.history.state?.oraculumDay ?? false)).toBe(false)
    await openDay(page, '17 December 2026')
    await page.goBack()
    await expect(dayDialog(page)).toHaveCount(0)
    await expect(page).toHaveURL(/#calendar$/)
  })
}

test('holiday and bill notices open the day; a shopping list notice goes to the list', async ({ page }) => {
  await setup(page, { notices: [], special, bills })
  await page.route('**/families/me/shopping-list', (r) => r.fulfill({ json: [{
    id: '00000000-0000-4000-8000-000000000001', productId: '00000000-0000-4000-8000-000000000002', name: 'Milk',
    category: 'pantry_staples', unit: 'litro', status: 'necessary', fixed: false, addedByMe: false,
    addedByEmail: 'a@b.c', addedAt: '2026-12-12T12:00:00Z',
  }] }))
  await page.goto('/#family')
  for (const name of [/Local holiday/, /Bill Rent: due/]) {
    await tapNotice(page, name)
    await expect(dayDialog(page).getByRole('heading', { name: '17 December 2026' })).toBeVisible()
    await expect(dayDialog(page).getByText('Local holiday')).toBeVisible()
    await expect(dayDialog(page).getByText('Rent')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(dayDialog(page)).toHaveCount(0)
  }
  await tapNotice(page, /added Milk/)
  await expect(page).toHaveURL(/#shopping-list$/)
  await expect(dayDialog(page)).toHaveCount(0)
})

test('when the month cannot be read only the day opens, with the calendar error', async ({ page }) => {
  await setup(page, { month: 500 })
  await page.goto('/#family')
  await tapNotice(page, /Market/)
  await expect(dayDialog(page).getByRole('heading', { name: '17 December 2026' })).toBeVisible()
  await expect(dayDialog(page).getByText('Could not load events')).toBeVisible()
  await expect(dayDialog(page).getByRole('checkbox')).toHaveCount(0)
})

for (const [name, month] of [
  ['deleted', [dentist]],
  ['done', [dentist, { ...market, done: true }]],
] as const) {
  test(`a ${name} event opens only the day, without a new error`, async ({ page }) => {
    await setup(page, { month: [...month] })
    await page.goto('/#family')
    await tapNotice(page, /Market/)
    await expect(summary(page, 'Dentist')).toHaveAttribute('aria-expanded', 'false')
    // O apagado some; o feito continua listado, fechado.
    if (name === 'deleted') await expect(summary(page, 'Market')).toHaveCount(0)
    else await expect(summary(page, 'Market')).toHaveAttribute('aria-expanded', 'false')
    await expect(dayDialog(page).getByText('Buy the Christmas turkey')).toHaveCount(0)
    await expect(dayDialog(page).locator('.message--error')).toHaveCount(0)
  })
}

for (const [name, status, month, hint] of [
  ['not connected', disconnected, [], 'Connect Google Calendar'],
  ['reconnect required', { ...connected, reconnectRequired: true }, [], 'Reconnect'],
  ['reconnection found while reading', connected, 409, 'Reconnect'],
] as const) {
  test(`${name}: the window shows holidays and bills without events or add buttons`, async ({ page }) => {
    await setup(page, { status, month: typeof month === 'number' ? month : [...month], notices: [], special, bills })
    await page.goto('/#family')
    await tapNotice(page, /Local holiday/)
    await expect(dayDialog(page)).toHaveCount(1)
    await expect(dayDialog(page).getByRole('heading', { name: '17 December 2026' })).toBeVisible()
    await expect(dayDialog(page).getByText('Local holiday')).toBeVisible()
    await expect(dayDialog(page).getByText('Rent')).toBeVisible()
    await expect(dayDialog(page).getByRole('button', { name: /^Add / })).toHaveCount(0)
    await expect(page.getByRole('button', { name: new RegExp(`^${hint}`) })).toBeVisible()
    await expect(page).toHaveURL(/#calendar$/)
    expect(await noHorizontalScroll(page)).toBe(true)
    // "Voltar" do celular fecha a janela e fica na tela.
    await page.goBack()
    await expect(dayDialog(page)).toHaveCount(0)
    await expect(page).toHaveURL(/#calendar$/)
    await page.reload()
    await expect(page.getByRole('button', { name: new RegExp(`^${hint}`) })).toBeVisible()
    await expect(dayDialog(page)).toHaveCount(0)
  })
}

test('an old event link without a connected calendar invites to connect; an invalid day is ignored', async ({ page }) => {
  await setup(page, { status: disconnected })
  await page.goto('/#calendar?day=2026-12-15&event=gone')
  await expect(dayDialog(page).getByText(/^Create a calendar for your family/)).toBeVisible()
  await expect(page).toHaveURL(/#calendar$/)
  await dayDialog(page).getByRole('button', { name: 'Close' }).click()
  await expect(dayDialog(page)).toHaveCount(0)

  await page.goto('/#family')
  await page.goto('/#calendar?day=2026-02-30')
  await expect(page).toHaveURL(/#calendar$/)
  await expect(page.getByRole('heading', { name: 'Calendar', level: 1 })).toBeVisible()
  await expect(dayDialog(page)).toHaveCount(0)
})

test('the destination is read from the address only with a real day', () => {
  expect(calendarDestination('#calendar?day=2026-12-17&event=a%40b%2F1')).toEqual({ day: '2026-12-17', eventId: 'a@b/1' })
  expect(calendarDestination('#calendar?day=2028-02-29')).toEqual({ day: '2028-02-29', eventId: undefined })
  for (const hash of ['#calendar', '#calendar?day=2026-02-30', '#calendar?day=2026-13-01', '#calendar?day=17/12/2026',
    '#calendar?event=a', '#pantry?day=2026-12-17']) {
    expect(calendarDestination(hash), hash).toBeNull()
  }
})

test('in pt and the dark theme, the dated notice and its window fit 360px', async ({ page }) => {
  await page.addInitScript(() => {
    window.localStorage.setItem('oraculum.theme', 'dark')
    window.localStorage.setItem('oraculum.language', 'pt')
  })
  await setup(page)
  await page.goto('/#family')
  await page.getByRole('button', { name: /^Notificações, / }).click()
  const link = page.getByRole('link', { name: /Market/ })
  await expect(link).toContainText('qui, 17/12 às 10:00')
  expect(await noHorizontalScroll(page)).toBe(true)
  // O nome no cabeçalho não encosta no botão de idioma.
  const name = (await page.locator('.topbar .oraculum-logo__name').boundingBox())!
  const language = (await page.locator('.topbar .language-switch').boundingBox())!
  expect(language.x - (name.x + name.width)).toBeGreaterThanOrEqual(8)
  await link.click()
  await expect(dayDialog(page).getByText('Buy the Christmas turkey')).toBeInViewport()
  expect(await noHorizontalScroll(page)).toBe(true)
})

test('an address with a destination still resolves to the calendar screen', () => {
  expect(viewFromHash('#calendar?day=2026-12-17&event=a')).toBe('calendar')
  expect(viewFromHash('#calendar')).toBe('calendar')
})
