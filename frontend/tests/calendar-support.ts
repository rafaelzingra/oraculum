import { expect, type Page, type Route } from '@playwright/test'

export type MockEvent = {
  id: string; title: string; allDay: boolean; start: string; end: string; description?: string; done?: boolean; emoji?: string
}
export type MockSpecial = { date: string; kind: 'BIRTHDAY' | 'HOLIDAY'; title: string; emoji?: string; ref?: string; note?: string }
export type MockBill = { id: string; name: string; dueDay: number }
export type MockStatus = {
  connected: boolean; reconnectRequired: boolean; calendarName?: string; connectedByEmail?: string; notShared: string[]
  sharePermissionMissing?: boolean
}

export const connected: MockStatus = {
  connected: true, reconnectRequired: false, calendarName: 'Oraculum - Family',
  connectedByEmail: 'person@example.com', notShared: [],
}
export const disconnected: MockStatus = { connected: false, reconnectRequired: false, notShared: [] }

export const GOOGLE_URL = 'https://accounts.example.test/auth?state=abc'

export type CalendarMock = {
  eventRequests: { from: string; to: string }[]
  specialRequests: { from: string; to: string }[]
  connectRequests: number
  deletes: number
  eventDeletes: string[]
  posts: unknown[]
  puts: { id: string; body: Record<string, unknown> }[]
  dones: { id: string; done: boolean }[]
  status: MockStatus
  billListRequests: number
  billPosts: Record<string, unknown>[]
  billPuts: { id: string; body: Record<string, unknown> }[]
  billDeletes: string[]
  /** PUTs da anotação de feriado e aniversário (Feature 066). */
  notePuts: { date: string; kind: string; ref: string; note: string }[]
}

type Options = {
  status?: MockStatus
  /** Resposta de `events` por mês (chave `from`); sem entrada, devolve lista vazia. */
  events?: Record<string, MockEvent[]>
  /** Resposta de `special-dates` por mês (chave `from`); sem entrada, devolve `[]`. */
  special?: Record<string, MockSpecial[]>
  onSpecialDates?: (route: Route, count: number) => Promise<void> | void
  onEvents?: (route: Route, count: number) => Promise<void> | void
  onConnect?: (route: Route) => Promise<void> | void
  bills?: MockBill[]
  /** Substitui a resposta de qualquer chamada de contas; recebe o método e o id (se houver). */
  onBills?: (route: Route, method: string, id: string | null) => Promise<void> | void
  onPost?: (route: Route, body: Record<string, unknown>) => Promise<void> | void
  /** Substitui a resposta do PUT (edição) de evento. */
  onEventPut?: (route: Route, id: string, body: Record<string, unknown>) => Promise<void> | void
  /** Substitui a resposta do PATCH de "feito". */
  onEventDone?: (route: Route, id: string, done: boolean) => Promise<void> | void
  /** Substitui a resposta do DELETE de evento; recebe o id. */
  onEventDelete?: (route: Route, id: string) => Promise<void> | void
  /** Substitui a resposta do PUT da anotação. */
  onNote?: (route: Route, body: { date: string; kind: string; ref: string; note: string }) => Promise<void> | void
}

/** Hoje fixo: domingo, 13/12/2026. A grade de dezembro de 2026 começa em 2026-11-29. */
export const TODAY = new Date('2026-12-13T12:00:00')

export async function setupCalendar(page: Page, options: Options = {}): Promise<CalendarMock> {
  const mock: CalendarMock = {
    eventRequests: [], specialRequests: [], connectRequests: 0, deletes: 0, eventDeletes: [], posts: [], puts: [], dones: [], status: options.status ?? connected,
    billListRequests: 0, billPosts: [], billPuts: [], billDeletes: [], notePuts: [],
  }
  const notes = new Map<string, string>()
  await page.clock.setFixedTime(TODAY)
  await page.setViewportSize({ width: 360, height: 740 })
  await page.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (r) => r.fulfill({ json: { id: 'user', email: 'person@example.com' } }))
  await page.route('**/families/me', (r) => r.fulfill({ json: { id: 'family', name: 'Family' } }))
  await page.route('**/families/me/members', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/users', (r) => r.fulfill({ json: [{ email: 'person@example.com' }] }))
  await page.route('**/families/me/invitations/active', (r) => r.fulfill({ json: { invitation: null } }))
  await page.route('**/families/me/products', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/stores', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/purchases', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list/suggestions', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list', (r) => r.fulfill({ json: [] }))
  await page.route('https://accounts.example.test/**', (r) => r.fulfill({ contentType: 'text/html', body: '<p>Google</p>' }))
  await page.route('**/families/me/calendar', (r) => {
    if (r.request().method() === 'DELETE') {
      mock.deletes += 1
      mock.status = disconnected
      return r.fulfill({ status: 204 })
    }
    return r.fulfill({ json: mock.status })
  })
  await page.route('**/families/me/calendar/connect', (r) => {
    mock.connectRequests += 1
    if (options.onConnect) return options.onConnect(r)
    return r.fulfill({ json: { url: GOOGLE_URL } })
  })
  const bills = [...(options.bills ?? [])]
  await page.route('**/families/me/bill-reminders**', (r) => {
    const method = r.request().method()
    const id = new URL(r.request().url()).pathname.split('/')[4] ?? null
    if (method === 'GET') mock.billListRequests += 1
    if (method === 'POST') mock.billPosts.push(r.request().postDataJSON() as Record<string, unknown>)
    if (method === 'PUT') mock.billPuts.push({ id: id ?? '', body: r.request().postDataJSON() as Record<string, unknown> })
    if (method === 'DELETE') mock.billDeletes.push(id ?? '')
    if (options.onBills) return options.onBills(r, method, id)
    if (method === 'POST') {
      const bill = { id: `bill-${bills.length + 1}-new`, ...(r.request().postDataJSON() as Omit<MockBill, 'id'>) }
      bills.push(bill)
      return r.fulfill({ status: 201, json: bill })
    }
    if (method === 'PUT') {
      const bill = { id: id ?? '', ...(r.request().postDataJSON() as Omit<MockBill, 'id'>) }
      return r.fulfill({ json: bill })
    }
    if (method === 'DELETE') return r.fulfill({ status: 204 })
    return r.fulfill({ json: bills })
  })
  await page.route('**/families/me/calendar/special-dates**', (r) => {
    const url = new URL(r.request().url())
    const from = url.searchParams.get('from') ?? ''
    mock.specialRequests.push({ from, to: url.searchParams.get('to') ?? '' })
    if (options.onSpecialDates) return options.onSpecialDates(r, mock.specialRequests.length)
    return r.fulfill({ json: (options.special?.[from] ?? []).map((item) => {
      const full = { emoji: '', ref: `${item.kind}-${item.title}`, note: '', ...item }
      return { ...full, note: notes.get(`${full.date}|${full.kind}|${full.ref}`) ?? full.note }
    }) })
  })
  await page.route('**/families/me/calendar/special-dates/note', (r) => {
    const body = r.request().postDataJSON() as { date: string; kind: string; ref: string; note: string }
    mock.notePuts.push(body)
    if (options.onNote) return options.onNote(r, body)
    const note = body.note.trim()
    notes.set(`${body.date}|${body.kind}|${body.ref}`, note)
    return r.fulfill({ json: { ...body, note } })
  })
  await page.route('**/families/me/calendar/events**', (r) => {
    const method = r.request().method()
    const path = new URL(r.request().url()).pathname.split('/')
    if (method === 'PUT') {
      const id = decodeURIComponent(path[5] ?? '')
      const body = r.request().postDataJSON() as Record<string, unknown>
      mock.puts.push({ id, body })
      if (options.onEventPut) return options.onEventPut(r, id, body)
      return r.fulfill({ json: { ...created(body), id } })
    }
    if (method === 'PATCH') {
      const id = decodeURIComponent(path[5] ?? '')
      const { done } = r.request().postDataJSON() as { done: boolean }
      mock.dones.push({ id, done })
      if (options.onEventDone) return options.onEventDone(r, id, done)
      const known = Object.values(options.events ?? {}).flat().find((item) => item.id === id)
      return r.fulfill({ json: { ...withDefaults(known ?? { id, title: id, allDay: true, start: '2026-12-15', end: '2026-12-16' }), done } })
    }
    if (r.request().method() === 'DELETE') {
      const id = decodeURIComponent(new URL(r.request().url()).pathname.split('/').pop() ?? '')
      mock.eventDeletes.push(id)
      if (options.onEventDelete) return options.onEventDelete(r, id)
      return r.fulfill({ status: 204 })
    }
    if (r.request().method() === 'POST') {
      const body = r.request().postDataJSON() as Record<string, unknown>
      mock.posts.push(body)
      if (options.onPost) return options.onPost(r, body)
      return r.fulfill({ status: 201, json: created(body) })
    }
    const url = new URL(r.request().url())
    const from = url.searchParams.get('from') ?? ''
    mock.eventRequests.push({ from, to: url.searchParams.get('to') ?? '' })
    if (options.onEvents) return options.onEvents(r, mock.eventRequests.length)
    return r.fulfill({ json: (options.events?.[from] ?? []).map(withDefaults) })
  })
  return mock
}

/** O backend sempre devolve `description` e `done`; os mocks só os escrevem quando importam. */
function withDefaults(event: MockEvent): Required<MockEvent> {
  return { description: '', done: false, emoji: '', ...event }
}

export function created(body: Record<string, unknown>): Required<MockEvent> {
  const date = String(body.date)
  const next = new Date(`${date}T00:00:00Z`)
  next.setUTCDate(next.getUTCDate() + 1)
  const allDay = body.allDay === true
  return {
    id: `created-${Math.random()}`, title: String(body.title), allDay,
    start: allDay ? date : `${date}T${body.startTime}:00-03:00`,
    end: allDay ? next.toISOString().slice(0, 10) : `${date}T${body.endTime}:00-03:00`,
    description: typeof body.description === 'string' ? body.description : '', done: false,
    emoji: typeof body.emoji === 'string' ? body.emoji : '',
  }
}

export const noHorizontalScroll = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)

export const dayButton = (page: Page, label: string) => page.getByRole('button', { name: new RegExp(`^${label}`) })
export const dayDialog = (page: Page) => page.getByRole('dialog')

/** Toca no dia da grade e espera a janela do dia (057). */
export async function openDay(page: Page, label: string) {
  await dayButton(page, label).click()
  await expect(dayDialog(page)).toBeVisible()
}

export async function closeDay(page: Page) {
  await page.keyboard.press('Escape')
  await expect(dayDialog(page)).toHaveCount(0)
}

/** Toca no compromisso da lista do dia: abre a descrição e as ações. */
export async function openEvent(page: Page, title: string) {
  const summary = dayDialog(page).getByRole('button', { name: new RegExp(`^${title},`) })
  if ((await summary.getAttribute('aria-expanded')) !== 'true') await summary.click()
  await expect(summary).toHaveAttribute('aria-expanded', 'true')
}

/** Abre a seção de contas, recolhida por padrão (057). */
export async function openBills(page: Page) {
  const toggle = page.getByRole('region', { name: 'Bills' }).getByRole('button', { name: /^Bills/ })
  if ((await toggle.getAttribute('aria-expanded')) !== 'true') await toggle.click()
  await expect(toggle).toHaveAttribute('aria-expanded', 'true')
}
