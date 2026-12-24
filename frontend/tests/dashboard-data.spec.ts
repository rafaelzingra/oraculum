import { applyLanguage } from '../src/i18n/currentLanguage'
import { expect, test } from '@playwright/test'
import { countNecessary, dayLabelFor, summarizeEvents, summarizePantry, summarizeSpent } from '../src/services/dashboard'
import type { CalendarEvent } from '../src/types/calendar'
import type { PantryItem } from '../src/types/pantry'
import type { ShoppingListItem } from '../src/types/shoppingList'
import type { Purchase } from '../src/types/purchase'
import { withSummary } from './helpers'

// Feature 044: estes testes rodam fora do navegador; o padrão ali é pt, e os textos esperados estão em inglês.
applyLanguage('en')

const store = { id: '00000000-0000-4000-8000-000000000001', name: 'Market' }
const product = { id: '00000000-0000-4000-8000-000000000010', name: 'Milk', category: 'dairy_eggs_deli', unit: 'litro' }
const purchase = (date: string, items: { quantity: string; unitPrice: string }[]) =>
  withSummary({ id: crypto.randomUUID(), date, store, items: items.map((item) => ({ product, ...item })) }) as Purchase

const today = '2026-12-13'
const allDay = (id: string, start: string, end: string): CalendarEvent => ({ id, title: id, allDay: true, start, end })

test('labels today, tomorrow and later days', () => {
  expect(dayLabelFor('2026-12-13', today)).toBe('Today')
  expect(dayLabelFor('2026-12-14', today)).toBe('Tomorrow')
  expect(dayLabelFor('2026-12-18', today)).toBe('18 Dec')
})

test('counts an ongoing multi-day event and ignores what ended', () => {
  expect(summarizeEvents([allDay('trip', '2026-12-10', '2026-12-15')], today).count).toBe(1)
  expect(summarizeEvents([allDay('past', '2026-12-12', '2026-12-13')], today).count).toBe(0)
  expect(summarizeEvents([allDay('now', '2026-12-12', '2026-12-14')], today).count).toBe(1)
})

test('counts only necessary shopping items', () => {
  const item = (status: string) => ({ status }) as ShoppingListItem
  expect(countNecessary([item('necessary'), item('completed'), item('necessary')])).toBe(2)
})

test('counts running low and out of stock products', () => {
  const item = (status: string) => ({ status }) as PantryItem
  expect(summarizePantry([item('in_stock'), item('running_low'), item('out_of_stock'), item('out_of_stock')])).toEqual({ count: 3, outOfStock: 2 })
})

test('spent this month matches the insights total', () => {
  const all = [purchase('2026-11-10', [{ quantity: '1.000', unitPrice: '100.00' }]), purchase('2026-12-10', [{ quantity: '2.000', unitPrice: '75.50' }])]
  const now = new Date(2026, 11, 24)
  expect(summarizeSpent(all, '2026-12', now)).toEqual({ total: 'R$ 151.00', variationPercent: 51, partial: true, cutoffDay: 24 })
  expect(summarizeSpent([], '2026-12', now)).toEqual({ total: 'R$ 0.00', variationPercent: null, partial: true, cutoffDay: 24 })
  expect(summarizeSpent(all, '2026-12', new Date(2027, 0, 5))).toMatchObject({ variationPercent: 51, partial: false, cutoffDay: 30 })
})
