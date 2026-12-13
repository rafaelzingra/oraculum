import { expect, test } from '@playwright/test'
import { withSummary } from './helpers'
import { buildInsights, formatCents, itemCents, shiftMonth } from '../src/services/insights'
import type { Purchase } from '../src/types/purchase'

const store = { id: '00000000-0000-4000-8000-000000000001', name: 'Market' }
const product = { id: '00000000-0000-4000-8000-000000000010', name: 'Milk', category: 'dairy_eggs_deli', unit: 'litro' }

export function purchase(date: string, items: { quantity: string; unitPrice: string; product?: typeof product }[], extra: Partial<Purchase> = {}): Purchase {
  return withSummary({ id: crypto.randomUUID(), date, store, items: items.map((item) => ({ product, ...item })), ...extra }) as Purchase
}

test('rounds each item half up before summing', () => {
  expect(itemCents('1.500', '2.50')).toBe(375)
  expect(itemCents('0.333', '1.00')).toBe(33)
  expect(itemCents('0.005', '1.00')).toBe(1)
  expect(itemCents('1.000', '0.01')).toBe(1)
  const result = buildInsights([purchase('2026-03-05', [{ quantity: '0.005', unitPrice: '1.00' }, { quantity: '0.005', unitPrice: '1.00' }])], '2026-03')
  expect(result.totalCents).toBe(2)
})

test('formats cents and shifts months', () => {
  expect(formatCents(15240)).toBe('R$ 152,40')
  expect(formatCents(5)).toBe('R$ 0,05')
  expect(shiftMonth('2026-01', -1)).toBe('2025-12')
  expect(shiftMonth('2026-12', 1)).toBe('2027-01')
})

test('summarizes a month with variation over the previous one', () => {
  const all = [purchase('2026-02-10', [{ quantity: '1.000', unitPrice: '100.00' }]), purchase('2026-03-10', [{ quantity: '1.000', unitPrice: '150.00' }])]
  const result = buildInsights(all, '2026-03')
  expect(result).toMatchObject({ totalCents: 15000, previousTotalCents: 10000, variationPercent: 50, hasPurchases: true })
  expect(buildInsights(all, '2026-02').variationPercent).toBeNull()
})

test('variation covers drops, equal totals and empty months', () => {
  const all = [purchase('2026-02-10', [{ quantity: '1.000', unitPrice: '200.00' }]), purchase('2026-03-10', [{ quantity: '1.000', unitPrice: '100.00' }])]
  expect(buildInsights(all, '2026-03').variationPercent).toBe(-50)
  const empty = buildInsights(all, '2026-05')
  expect(empty).toMatchObject({ totalCents: 0, hasPurchases: false, variationPercent: null })
})

test('puts future dates in their own month', () => {
  const all = [purchase('2027-01-02', [{ quantity: '1.000', unitPrice: '10.00' }])]
  expect(buildInsights(all, '2027-01').totalCents).toBe(1000)
  expect(buildInsights(all, '2026-12').totalCents).toBe(0)
})

const bread = { id: '00000000-0000-4000-8000-000000000011', name: 'Bread', category: 'bakery', unit: 'unidade' }
const other = { id: '00000000-0000-4000-8000-000000000002', name: 'Market' }

test('groups by category and market with percentages and order', () => {
  const all = [
    purchase('2026-03-02', [{ quantity: '1.000', unitPrice: '30.00' }, { quantity: '1.000', unitPrice: '10.00', product: bread }]),
    purchase('2026-03-03', [{ quantity: '1.000', unitPrice: '60.00', product: bread }], { store: other }),
  ]
  const result = buildInsights(all, '2026-03')
  expect(result.categories.map((c) => [c.label, c.cents, c.percent])).toEqual([['Bakery', 7000, 70], ['Dairy, Eggs & Deli', 3000, 30]])
  expect(result.markets.map((m) => [m.key, m.cents, m.percent])).toEqual([[other.id, 6000, 60], [store.id, 4000, 40]])
})

test('keeps markets with the same name separate and breaks ties by name', () => {
  const all = [purchase('2026-03-02', [{ quantity: '1.000', unitPrice: '10.00' }]), purchase('2026-03-03', [{ quantity: '1.000', unitPrice: '10.00', product: bread }], { store: other })]
  const result = buildInsights(all, '2026-03')
  expect(result.markets).toHaveLength(2)
  expect(result.categories.map((c) => c.label)).toEqual(['Bakery', 'Dairy, Eggs & Deli'])
})

test('picks the most bought product by distinct purchases and the most used market', () => {
  const all = [
    purchase('2026-03-02', [{ quantity: '1.000', unitPrice: '1.00' }, { quantity: '1.000', unitPrice: '1.00' }, { quantity: '1.000', unitPrice: '1.00', product: bread }]),
    purchase('2026-03-03', [{ quantity: '1.000', unitPrice: '1.00', product: bread }]),
    purchase('2026-03-04', [{ quantity: '1.000', unitPrice: '1.00', product: bread }], { store: other }),
  ]
  const result = buildInsights(all, '2026-03')
  expect(result.topProduct).toEqual({ name: 'Bread', purchases: 3 })
  expect(result.topMarket).toEqual({ name: 'Market', purchases: 2 })
  expect(buildInsights(all, '2026-05')).toMatchObject({ categories: [], markets: [], topProduct: null, topMarket: null })
})
