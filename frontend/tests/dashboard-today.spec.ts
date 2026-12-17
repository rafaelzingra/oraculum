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

const timed = { id: 'e1', title: 'Dentist', allDay: false, start: '2026-12-13T15:30:00-03:00', end: '2026-12-13T16:30:00-03:00' }
const allDay = { id: 'e2', title: 'Trip', allDay: true, start: '2026-12-13', end: '2026-12-14' }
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
