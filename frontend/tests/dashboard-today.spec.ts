import { applyLanguage } from '../src/i18n/currentLanguage'
import { expect, test } from '@playwright/test'
import { buildAgenda, loadAgenda } from '../src/services/dashboard'

// Features 053 e 058: "Hoje" e "Próximos eventos" fora do navegador; o fetch é trocado por respostas simuladas.
applyLanguage('en')

type Reply = { status?: number; json?: unknown }
type Replies = { events: Reply; special: Reply; bills: Reply }

async function withFetch<T>(replies: Replies, run: () => Promise<T>): Promise<T> {
  const original = globalThis.fetch
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = String(input)
    const reply = url.includes('/calendar/events') ? replies.events : url.includes('special-dates') ? replies.special : replies.bills
    return new Response(JSON.stringify(reply.json ?? []), { status: reply.status ?? 200, headers: { 'Content-Type': 'application/json' } })
  }) as typeof fetch
  try {
    return await run()
  } finally {
    globalThis.fetch = original
  }
}

const timed = { id: 'e1', title: 'Dentist', allDay: false, start: '2026-12-13T15:30:00-03:00', end: '2026-12-13T16:30:00-03:00', description: '', done: false }
const allDay = { id: 'e2', title: 'Trip', allDay: true, start: '2026-12-13', end: '2026-12-14', description: '', done: false }
const birthday = { date: '2026-12-14', kind: 'BIRTHDAY', title: 'Ana' }
const holiday = { date: '2026-12-13', kind: 'HOLIDAY', title: 'Holiday' }
const bill = { id: 'b1', name: 'Light', dueDay: 14 }
const none = { json: [] }
const noon = new Date('2026-12-13T15:00:00Z')
const keys = (items: { kind: string; day: string }[]) => items.map((item) => `${item.kind}:${item.day}`)
const titles = (items: { title: string }[]) => items.map((item) => item.title)
const holidayOn = (date: string) => ({ date, kind: 'HOLIDAY' as const, title: date })

test('splits the four kinds into today and the next days, all-day before timed', async () => {
  const result = await withFetch({ events: { json: [timed, allDay] }, special: { json: [birthday, holiday] }, bills: { json: [bill] } },
    () => loadAgenda(noon))
  expect(result.state).toBe('ok')
  if (result.state !== 'ok') return
  expect(keys(result.value.today)).toEqual(['holiday:2026-12-13', 'event:2026-12-13', 'event:2026-12-13'])
  expect(keys(result.value.soon)).toEqual(['birthday:2026-12-14', 'bill:2026-12-14'])
  expect(result.value.later).toEqual([])
  expect(result.value.today.at(2)?.timeLabel).toBe('15:30')
  expect(result.value.today[1].timeLabel).toBeUndefined()
  expect(result.value.calendar).toBe('ok')
  expect(result.value.calendarError).toBeUndefined()
})

test('asks the three sources once, for today plus 30 days', async () => {
  const original = globalThis.fetch
  const urls: string[] = []
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    urls.push(String(input))
    return new Response('[]', { status: 200, headers: { 'Content-Type': 'application/json' } })
  }) as typeof fetch
  try {
    await loadAgenda(noon)
  } finally {
    globalThis.fetch = original
  }
  expect(urls.sort()).toEqual(['/families/me/bill-reminders', '/families/me/calendar/events?from=2026-12-13&to=2027-01-13',
    '/families/me/calendar/special-dates?from=2026-12-13&to=2027-01-13'])
})

test('the periods end at today plus 3 and today plus 30, across the month end', () => {
  const dates = ['2026-12-30', '2026-12-31', '2027-01-03', '2027-01-04', '2027-01-30', '2027-01-31'].map(holidayOn)
  const agenda = buildAgenda([], dates, [], '2026-12-31')
  expect(titles(agenda.today)).toEqual(['2026-12-31'])
  expect(titles(agenda.soon)).toEqual(['2027-01-03'])
  expect(titles(agenda.later)).toEqual(['2027-01-04', '2027-01-30'])
})

test('a bill shows once, at its next occurrence, and only in today when due today', () => {
  const agenda = buildAgenda([], [], [{ id: 'a', name: 'Due today', dueDay: 31 }, { id: 'b', name: 'Rent', dueDay: 1 }], '2026-12-31')
  expect(titles(agenda.today)).toEqual(['Due today'])
  expect(keys(agenda.soon)).toEqual(['bill:2027-01-01'])
  expect(agenda.later).toEqual([])
  expect(keys(buildAgenda([], [], [{ id: 'w', name: 'Water', dueDay: 31 }], '2027-02-27').soon)).toEqual(['bill:2027-02-28'])
})

test('an ongoing several-day event stays only in today, done events included', () => {
  const trip = { ...allDay, start: '2026-12-11', end: '2026-12-18', done: true, emoji: '' }
  const agenda = buildAgenda([trip], [], [], '2026-12-13')
  expect(titles(agenda.today)).toEqual(['Trip'])
  expect([...agenda.soon, ...agenda.later]).toEqual([])
})

test('a partial failure still shows what came and keeps the calendar error', async () => {
  const result = await withFetch({ events: { status: 500 }, special: { json: [holiday] }, bills: { status: 500 } },
    () => loadAgenda(noon))
  expect(result.state).toBe('ok')
  if (result.state !== 'ok') return
  expect(result.value.today).toHaveLength(1)
  expect(result.value.calendarError).toBe('Could not load events. Try again.')
})

test('only a total failure is an error', async () => {
  const result = await withFetch({ events: { status: 500 }, special: { status: 500 }, bills: { status: 500 } },
    () => loadAgenda(noon))
  expect(result.state).toBe('error')
})

test('Calendar not connected or to reconnect is not an error, even if the others fail', async () => {
  const empty = { state: 'ok', value: { today: [], soon: [], later: [] } }
  const notConnected = await withFetch({ events: { status: 404 }, special: { status: 500 }, bills: { status: 500 } },
    () => loadAgenda(noon))
  expect(notConnected).toMatchObject({ ...empty, value: { ...empty.value, calendar: 'notConnected' } })
  const reconnect = await withFetch({ events: { status: 409 }, special: none, bills: none }, () => loadAgenda(noon))
  expect(reconnect).toMatchObject({ ...empty, value: { ...empty.value, calendar: 'reconnect' } })
})

test('"Vem aí" keeps up to 5 items from today on, with bills at their next occurrence', async () => {
  const { buildUpcoming, nextBillDay } = await import('../src/services/agenda')
  const events = [
    { id: 'p', title: 'Past', allDay: false, start: '2026-12-01T10:00:00-03:00', end: '2026-12-01T11:00:00-03:00', description: '', done: false },
    { id: 'n', title: 'Now', allDay: false, start: '2026-12-20T10:00:00-03:00', end: '2026-12-20T11:00:00-03:00', description: '', done: false },
  ]
  const dates = [
    { date: '2026-12-05', kind: 'BIRTHDAY' as const, title: 'Old' },
    { date: '2026-12-25', kind: 'HOLIDAY' as const, title: 'Christmas' },
  ]
  const bills = [{ id: 'a', name: 'Past bill', dueDay: 2 }, { id: 'b', name: 'Late bill', dueDay: 30 }]
  const items = buildUpcoming(events, dates, bills, '2026-12-13')
  expect(items.map((item) => `${item.day}:${item.title}`)).toEqual([
    '2026-12-20:Now', '2026-12-25:Christmas', '2026-12-30:Late bill', '2027-01-02:Past bill',
  ])
  expect(buildUpcoming(events, dates, bills, '2026-12-13', 2)).toHaveLength(2)
  expect(nextBillDay({ id: 'x', name: 'x', dueDay: 31 }, '2027-02-10')).toBe('2027-02-28')
  expect(nextBillDay({ id: 'x', name: 'x', dueDay: 5 }, '2026-12-13')).toBe('2027-01-05')
})

test('buildUpcoming ignores done events', async () => {
  const { buildUpcoming } = await import('../src/services/agenda')
  const open = { id: 'o', title: 'Open', allDay: true, start: '2026-12-14', end: '2026-12-15', description: '', done: false }
  const done = { ...open, id: 'd', title: 'Done', done: true }
  expect(buildUpcoming([open, done], [], [], '2026-12-13').map((item) => item.title)).toEqual(['Open'])
})
