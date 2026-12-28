import { applyLanguage } from '../src/i18n/currentLanguage'
import { expect, test } from '@playwright/test'
import { buildNotifications, loadNotifications, shortName } from '../src/services/notifications'
import { chunk, markReadInBatches } from '../src/services/notificationReads'
import type { CalendarEvent } from '../src/types/calendar'
import type { PantryItem } from '../src/types/pantry'
import type { ShoppingListItem } from '../src/types/shoppingList'

// Feature 044: estes testes rodam fora do navegador; o padrão ali é pt, e os textos esperados estão em inglês.
applyLanguage('en')

const now = new Date('2026-12-13T15:00:00-03:00')
const none = new Set<string>()
const allDay = (id: string, start: string, end: string): CalendarEvent => ({ id, title: id, allDay: true, start, end, description: '', done: false })
const pantryItem = (productId: string, status: PantryItem['status']): PantryItem =>
  ({ productId, name: productId, category: 'x', unit: 'litro', status, adjusted: false, lastPurchaseDate: '2026-12-01' })
const listItem = (id: string, extra: Partial<ShoppingListItem>) =>
  ({ id, name: id, addedByMe: false, addedByEmail: 'a@b.c', addedAt: '2026-12-12T10:00:00Z', ...extra }) as ShoppingListItem

test('the window is today through today + 7, inclusive', () => {
  const dates = ['2026-12-12', '2026-12-13', '2026-12-20', '2026-12-21'].map((date) => ({ date, kind: 'HOLIDAY' as const, title: date }))
  const result = buildNotifications({ specialDates: dates }, none, now)
  expect(result.map((notice) => notice.key)).toEqual(['special:2026-12-13:HOLIDAY:2026-12-13', 'special:2026-12-20:HOLIDAY:2026-12-20'])
  expect(result[0].target).toBe('#calendar?day=2026-12-13')
})

test('a bill due on day 31 falls on the last day of a short month and across the year boundary', () => {
  const february = new Date('2027-02-25T12:00:00-03:00')
  const bills = [{ id: 'b', name: 'Rent', dueDay: 31 }]
  expect(buildNotifications({ bills }, none, february).map((notice) => notice.key)).toEqual(['bill:b:2027-02-28'])
  const december = new Date('2026-12-28T12:00:00-03:00')
  expect(buildNotifications({ bills: [{ id: 'c', name: 'Gas', dueDay: 2 }] }, none, december).map((notice) => notice.key))
    .toEqual(['bill:c:2027-01-02'])
  expect(buildNotifications({ bills }, none, now).map((notice) => notice.key)).toEqual([])
})

test('a multi-day event keeps one stable key so a read stays read tomorrow', () => {
  const trip = allDay('trip', '2026-12-12', '2026-12-16')
  const todayKeys = buildNotifications({ events: [trip] }, none, now).map((notice) => notice.key)
  expect(todayKeys).toEqual(['event:trip:2026-12-12'])
  const tomorrow = new Date('2026-12-14T09:00:00-03:00')
  const read = buildNotifications({ events: [trip] }, new Set(todayKeys), tomorrow)
  expect(read[0].read).toBe(true)
  expect(buildNotifications({ events: [allDay('past', '2026-12-10', '2026-12-13')] }, none, now)).toEqual([])
})

test('orders by distance from today, ties by type, then the newest list item', () => {
  const sources = {
    events: [allDay('later', '2026-12-20', '2026-12-21'), allDay('soon', '2026-12-14', '2026-12-15'), allDay('now', '2026-12-13', '2026-12-14')],
    bills: [{ id: 'b', name: 'Rent', dueDay: 18 }],
    list: [listItem('milk', { addedAt: '2026-12-13T12:00:00Z', addedByEmail: 'x@b.c' }), listItem('eggs', { addedAt: '2026-12-13T13:00:00Z' })],
    pantry: [pantryItem('rice', 'out_of_stock')],
  }
  const result = buildNotifications(sources, none, now)
  expect(result.map((notice) => notice.title)).toEqual([
    'now', 'A added eggs to the shopping list', 'X added milk to the shopping list', 'rice ran out',
    'soon', 'Bill Rent: due', 'later',
  ])
  expect(result[0].day).toBe('2026-12-13')
  expect(result[3].when).toBeUndefined()
})

test('a fact today ranks above a bill in 5 days, and the pantry above a bill tomorrow', () => {
  const result = buildNotifications({
    events: [allDay('today', '2026-12-13', '2026-12-14')],
    bills: [{ id: 'a', name: 'Gas', dueDay: 18 }, { id: 'b', name: 'Rent', dueDay: 14 }],
    pantry: [pantryItem('rice', 'running_low')],
  }, none, now)
  expect(result.map((notice) => notice.type)).toEqual(['event', 'pantry', 'bill', 'bill'])
  expect(result[2].day).toBe('2026-12-14')
})

test('facts carry today, tomorrow and in N days', () => {
  const dates = ['2026-12-13', '2026-12-14', '2026-12-16'].map((date) => ({ date, kind: 'HOLIDAY' as const, title: date }))
  const result = buildNotifications({ specialDates: dates }, none, now)
  expect(result.map((notice) => notice.when)).toEqual(['today', 'tomorrow', 'in 3 days'])
  expect(result.map((notice) => notice.title)).toEqual(dates.map((item) => item.title))
})

test('facts carry a short date, with the start time only on the day a timed event begins', () => {
  const timed = (id: string, start: string, end: string): CalendarEvent => ({ ...allDay(id, start, end), allDay: false })
  const result = buildNotifications({
    events: [
      timed('market', '2026-12-19T10:00:00-03:00', '2026-12-19T11:00:00-03:00'),
      timed('trip', '2026-12-12T08:00:00-03:00', '2026-12-14T18:00:00-03:00'),
      allDay('party', '2026-12-20', '2026-12-21'),
    ],
    bills: [{ id: 'b', name: 'Rent', dueDay: 18 }],
    pantry: [pantryItem('rice', 'out_of_stock')],
  }, none, now)
  expect(Object.fromEntries(result.map((notice) => [notice.title, notice.dateLabel]))).toEqual({
    trip: 'Sun, 12/13', market: 'Sat, 12/19 at 10:00', party: 'Sun, 12/20', 'Bill Rent: due': 'Fri, 12/18',
    'rice ran out': undefined,
  })
  expect(result.find((notice) => notice.title === 'market')!.eventId).toBe('market')
  // Vários dias que começam dentro da janela: o primeiro dia é o do início, com o horário.
  const camp = buildNotifications({ events: [timed('camp', '2026-12-15T08:00:00-03:00', '2026-12-17T18:00:00-03:00')] }, none, now)
  expect(camp[0].dateLabel).toBe('Tue, 12/15 at 08:00')
  applyLanguage('pt')
  const pt = buildNotifications({ events: [timed('mercado', '2026-12-19T10:00:00-03:00', '2026-12-19T11:00:00-03:00')] }, none, now)
  applyLanguage('en')
  expect(pt[0].dateLabel).toBe('sáb, 19/12 às 10:00')
})

test('list notices skip own, old and unknown-author items', () => {
  const items = [
    listItem('own', { addedByMe: true }), listItem('old', { addedAt: '2026-12-01T10:00:00Z' }),
    listItem('legacy', { addedAt: null, addedByEmail: null }), listItem('noauthor', { addedByEmail: null }),
    listItem('ok', {}),
  ]
  const result = buildNotifications({ list: items }, none, now)
  expect(result.map((notice) => notice.title)).toEqual(['A added ok to the shopping list'])
  expect(result[0].key).toBe('list-group:a@b.c:2026-12-12')
  expect(result[0].keys).toEqual(['list:ok:2026-12-12T10:00:00Z'])
})

test('a suggestion with a pantry notice is merged into it', () => {
  const suggestion = (productId: string) => ({ productId, name: productId, category: 'x', unit: 'litro' as const, reason: 'running_low' as const })
  const result = buildNotifications({
    pantry: [pantryItem('rice', 'running_low'), pantryItem('beans', 'in_stock')],
    suggestions: [suggestion('rice'), suggestion('beans')],
  }, none, now)
  expect(result.map((notice) => notice.key).sort()).toEqual(['pantry:rice:running_low:2026-12-01', 'suggestion:beans'])
})

test('read comes from the key set', () => {
  const result = buildNotifications({ pantry: [pantryItem('rice', 'out_of_stock')] }, new Set(['pantry:rice:out_of_stock:2026-12-01']), now)
  expect(result[0].read).toBe(true)
})

test('splits more than 200 unread keys into batches and reports only failed batches', async () => {
  const keys = Array.from({ length: 450 }, (_, index) => `k${index}`)
  expect(chunk(keys, 200).map((batch) => batch.length)).toEqual([200, 200, 50])
  const sizes: number[] = []
  const failed = await markReadInBatches(keys, async (batch) => {
    sizes.push(batch.length)
    return batch[0] !== 'k200'
  })
  expect(sizes).toEqual([200, 200, 50])
  expect(failed).toHaveLength(200)
  expect(failed[0]).toBe('k200')
})

test('a failing source contributes zero notices and only all failing is an error', async () => {
  const original = globalThis.fetch
  const answer = (failing: (url: string) => boolean) => async (input: RequestInfo | URL) => {
    const url = String(input)
    if (failing(url)) return new Response('{}', { status: 500 })
    if (url.includes('notification-reads')) return Response.json({ keys: [] })
    if (url.includes('special-dates')) return Response.json([{ date: '2026-12-14', kind: 'HOLIDAY', title: 'Fest' }])
    return Response.json([])
  }
  try {
    globalThis.fetch = answer((url) => !url.includes('special-dates') && !url.includes('notification-reads')) as typeof fetch
    const partial = await loadNotifications(true, now)
    expect(partial.ok && partial.notifications.map((notice) => notice.title)).toEqual(['Fest'])
    globalThis.fetch = answer((url) => !url.includes('notification-reads')) as typeof fetch
    expect(await loadNotifications(true, now)).toEqual({ ok: false })
    globalThis.fetch = answer((url) => url.includes('notification-reads')) as typeof fetch
    expect(await loadNotifications(true, now)).toEqual({ ok: false })
    globalThis.fetch = answer(() => false) as typeof fetch
    expect(await loadNotifications(false, now)).toEqual({ ok: true, notifications: [] })
  } finally {
    globalThis.fetch = original
  }
})

test('a list notice carries the relative date it was added: today, yesterday, N days ago', () => {
  const list = [
    listItem('a', { addedAt: '2026-12-13T09:00:00-03:00' }),
    listItem('b', { addedAt: '2026-12-12T20:00:00-03:00' }),
    listItem('c', { addedAt: '2026-12-10T10:00:00-03:00' }),
  ]
  const ago = Object.fromEntries(buildNotifications({ list }, none, now).map((notice) => [notice.keys?.[0].split(':')[1], notice.when]))
  expect(ago).toEqual({ a: 'today', b: 'yesterday', c: '3 days ago' })
})

test('a done event produces no notification', () => {
  const open = allDay('open', '2026-12-14', '2026-12-15')
  const done = { ...allDay('done', '2026-12-14', '2026-12-15'), done: true }
  expect(buildNotifications({ events: [open, done] }, none, now).map((notice) => notice.key.includes('done'))).toEqual([false])
})

test('a recurring suggestion creates no bell notice', () => {
  const suggestion = { productId: 'milk', name: 'milk', category: 'x', unit: 'litro' as const, reason: 'recurring' as const }
  expect(buildNotifications({ suggestions: [suggestion] }, none, now)).toEqual([])
})

const many = (n: number, extra: Partial<ShoppingListItem> = {}) =>
  Array.from({ length: n }, (_, index) => listItem(`i${index}`, { addedAt: `2026-12-13T1${index}:00:00Z`, ...extra }))
const keysOf = (n: number) => many(n).map((item) => `list:${item.id}:${item.addedAt}`)

test('eight items from the same person and day become one notice with eight keys', () => {
  const result = buildNotifications({ list: many(8) }, none, now)
  expect(result).toHaveLength(1)
  expect(result[0].keys).toEqual(keysOf(8))
  expect(result[0].title).toBe('A added 8 items to the list')
  expect(result[0].read).toBe(false)
})

test('other people and other days make separate notices', () => {
  const list = [listItem('a', {}), listItem('b', { addedByEmail: 'z@b.c' }), listItem('c', { addedAt: '2026-12-11T10:00:00Z' })]
  expect(buildNotifications({ list }, none, now)).toHaveLength(3)
})

test('a fully read group shows the total and is read', () => {
  const result = buildNotifications({ list: many(8) }, new Set(keysOf(8)), now)
  expect(result[0].read).toBe(true)
  expect(result[0].count).toBe(8)
  expect(result[0].title).toBe('A added 8 items to the list')
})

test('a partly read group counts only the new items and stays unread', () => {
  const result = buildNotifications({ list: many(8) }, new Set(keysOf(5)), now)
  expect(result[0].read).toBe(false)
  expect(result[0].count).toBe(3)
  expect(result[0].title).toBe('A added 3 items to the list')
})

test('a group with a single new item names that product', () => {
  const result = buildNotifications({ list: many(8) }, new Set(keysOf(7)), now)
  expect(result[0].read).toBe(false)
  expect(result[0].title).toBe('A added i7 to the shopping list')
})

test('a group keeps one entry per person case-insensitively', () => {
  const list = [listItem('a', {}), listItem('b', { addedByEmail: 'A@B.C' })]
  expect(buildNotifications({ list }, none, now)).toHaveLength(1)
})

test('shortName takes the first name part and falls back to the full email', () => {
  expect(shortName('marina.silva@x.com')).toBe('Marina')
  expect(shortName('joao_pedro@x.com')).toBe('Joao')
  expect(shortName('ana+tag@x.com')).toBe('Ana')
  expect(shortName('maria-clara@x.com')).toBe('Maria')
  expect(shortName('+@x.com')).toBe('+@x.com')
  expect(shortName('123@x.com')).toBe('123@x.com')
  expect(shortName('@x.com')).toBe('@x.com')
})
