import { applyLanguage } from '../src/i18n/currentLanguage'
import { expect, test } from '@playwright/test'
import { buildToday, loadToday } from '../src/services/dashboard'

// Feature 053: "Hoje na família" fora do navegador; o fetch é trocado por respostas simuladas.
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

test('lists the four kinds, today before tomorrow and all-day before timed', async () => {
  const result = await withFetch({ events: { json: [timed, allDay] }, special: { json: [birthday, holiday] }, bills: { json: [bill] } },
    () => loadToday(new Date('2026-12-13T15:00:00Z')))
  expect(result.state).toBe('ok')
  if (result.state !== 'ok') return
  expect(result.value.map((item) => `${item.kind}:${item.day}`)).toEqual([
    'holiday:2026-12-13', 'event:2026-12-13', 'event:2026-12-13', 'birthday:2026-12-14', 'bill:2026-12-14',
  ])
  expect(result.value.at(2)?.timeLabel).toBe('15:30')
  expect(result.value[1].timeLabel).toBeUndefined()
})

test('tomorrow crosses the month end', () => {
  const items = buildToday([], [{ date: '2027-01-01', kind: 'HOLIDAY', title: 'New Year' }], [{ id: 'b', name: 'Rent', dueDay: 1 }], '2026-12-31')
  expect(items.map((item) => `${item.kind}:${item.day}`)).toEqual(['holiday:2027-01-01', 'bill:2027-01-01'])
})

test('a bill due on day 31 shows up on 28 February', () => {
  const items = buildToday([], [], [{ id: 'b', name: 'Water', dueDay: 31 }], '2027-02-27')
  expect(items.map((item) => item.day)).toEqual(['2027-02-28'])
  expect(buildToday([], [], [{ id: 'b', name: 'Water', dueDay: 31 }], '2027-02-20')).toEqual([])
})

test('a partial failure still shows what came', async () => {
  const result = await withFetch({ events: { status: 500 }, special: { json: [holiday] }, bills: { status: 500 } },
    () => loadToday(new Date('2026-12-13T15:00:00Z')))
  expect(result.state).toBe('ok')
  if (result.state === 'ok') expect(result.value).toHaveLength(1)
})

test('only a total failure is an error', async () => {
  const result = await withFetch({ events: { status: 500 }, special: { status: 500 }, bills: { status: 500 } },
    () => loadToday(new Date('2026-12-13T15:00:00Z')))
  expect(result.state).toBe('error')
})

test('Calendar not connected is ignored, even if the others fail', async () => {
  const result = await withFetch({ events: { status: 404 }, special: { status: 500 }, bills: { status: 500 } },
    () => loadToday(new Date('2026-12-13T15:00:00Z')))
  expect(result).toEqual({ state: 'ok', value: [] })
  const empty = await withFetch({ events: { status: 409 }, special: none, bills: none }, () => loadToday(new Date('2026-12-13T15:00:00Z')))
  expect(empty).toEqual({ state: 'ok', value: [] })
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
