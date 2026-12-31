import { applyLanguage } from '../src/i18n/currentLanguage'
import { expect, test } from '@playwright/test'
import { withSummary } from './helpers'
import { buildInsights, formatCents, itemCents, shiftMonth } from '../src/services/insights'
import type { Purchase } from '../src/types/purchase'

// Feature 044: estes testes rodam fora do navegador; o padrão ali é pt, e os textos esperados estão em inglês.
applyLanguage('en')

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
  expect(formatCents(15240)).toBe('R$ 152.40')
  expect(formatCents(5)).toBe('R$ 0.05')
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

test('counts a product once per purchase and a market per purchase', () => {
  const all = [
    purchase('2026-03-02', [{ quantity: '1.000', unitPrice: '1.00' }, { quantity: '1.000', unitPrice: '1.00' }, { quantity: '1.000', unitPrice: '1.00', product: bread }]),
    purchase('2026-03-03', [{ quantity: '1.000', unitPrice: '1.00', product: bread }]),
    purchase('2026-03-04', [{ quantity: '1.000', unitPrice: '1.00', product: bread }], { store: other }),
  ]
  const result = buildInsights(all, '2026-03')
  expect(result.products.byCount[0]).toMatchObject({ name: 'Bread', purchases: 3 })
  expect(result.products.byCount.find((p) => p.name === 'Milk')).toMatchObject({ purchases: 1, cents: 200 })
  expect(result.markets.find((m) => m.key === store.id)).toMatchObject({ purchases: 2 })
  expect(buildInsights(all, '2026-05')).toMatchObject({ categories: [], markets: [], products: { byCount: [], bySpend: [] } })
})

const priced = (date: string, unitPrice: string, extra: Partial<Purchase> = {}) => purchase(date, [{ quantity: '1.000', unitPrice }], extra)

test('does not expose price trends', () => {
  const result = buildInsights([priced('2026-02-20', '100.00'), priced('2026-03-05', '120.00')], '2026-03')
  expect(result).not.toHaveProperty('trends')
  expect(result).toMatchObject({ totalCents: 12000, previousTotalCents: 10000, variationPercent: 20 })
  expect(result).not.toHaveProperty('topProduct')
  expect(result).not.toHaveProperty('topMarket')
})

test('flags products bought 1.5 times above the average of at least two earlier months', () => {
  const qty = (date: string, quantity: string) => purchase(date, [{ quantity, unitPrice: '1.00' }])
  const base = [qty('2026-01-10', '2.000'), qty('2026-02-10', '4.000')]
  expect(buildInsights([...base, qty('2026-03-10', '4.500')], '2026-03').aboveUsual).toEqual([
    expect.objectContaining({ name: 'Milk', quantity: '4.5', average: '3', unit: 'litro' })])
  expect(buildInsights([...base, qty('2026-03-10', '4.400')], '2026-03').aboveUsual).toEqual([])
  expect(buildInsights([base[1], qty('2026-03-10', '9.000')], '2026-03').aboveUsual).toEqual([])
})

test('sums quantities inside a month and sorts by ratio', () => {
  const all = [
    purchase('2026-01-10', [{ quantity: '1.000', unitPrice: '1.00' }, { quantity: '1.000', unitPrice: '1.00', product: bread }]),
    purchase('2026-02-10', [{ quantity: '1.000', unitPrice: '1.00' }, { quantity: '1.000', unitPrice: '1.00', product: bread }]),
    purchase('2026-03-10', [{ quantity: '1.000', unitPrice: '1.00' }, { quantity: '3.000', unitPrice: '1.00', product: bread }]),
    purchase('2026-03-11', [{ quantity: '1.000', unitPrice: '1.00' }]),
  ]
  expect(buildInsights(all, '2026-03').aboveUsual.map((entry) => [entry.name, entry.ratio])).toEqual([['Bread', 3], ['Milk', 2]])
})

// Feature 070: janela de comparação, resumo e listas.
const at = (year: number, month: number, day: number) => new Date(year, month - 1, day)
const on = (date: string, unitPrice: string, extra: Partial<Purchase> = {}) => priced(date, unitPrice, extra)

test('compares the same days while the month is open', () => {
  const all = [on('2026-11-05', '100.00'), on('2026-11-25', '500.00'), on('2026-12-10', '150.00'), on('2026-12-28', '50.00')]
  const result = buildInsights(all, '2026-12', at(2026, 12, 24))
  expect(result).toMatchObject({ partial: true, cutoffDay: 24, totalCents: 20000, previousTotalCents: 10000, variationPercent: 50, purchaseCount: 1, purchaseCountDelta: 0 })
})

test('compares whole months when the month is closed', () => {
  const all = [on('2026-11-05', '100.00'), on('2026-11-25', '100.00'), on('2026-12-10', '300.00')]
  const result = buildInsights(all, '2026-12', at(2027, 1, 3))
  expect(result).toMatchObject({ partial: false, previousTotalCents: 20000, variationPercent: 50, purchaseCount: 1, purchaseCountDelta: -1 })
})

test('on December 31 the cutoff is the length of November', () => {
  const all = [on('2026-11-30', '100.00'), on('2026-12-31', '300.00'), on('2026-12-30', '100.00')]
  const result = buildInsights(all, '2026-12', at(2026, 12, 31))
  expect(result).toMatchObject({ partial: true, cutoffDay: 30, previousTotalCents: 10000, variationPercent: 0, totalCents: 40000, purchaseCount: 1 })
})

test('has no variation or count difference without purchases in the previous window', () => {
  const all = [on('2026-11-28', '100.00'), on('2026-12-10', '300.00')]
  const result = buildInsights(all, '2026-12', at(2026, 12, 24))
  expect(result).toMatchObject({ variationPercent: null, purchaseCountDelta: null, previousTotalCents: 0 })
  expect(buildInsights(all, '2026-12', at(2027, 1, 2)).variationPercent).toBe(200)
})

test('computes the price per purchase and the monthly average of up to three closed months', () => {
  const now = at(2026, 12, 24)
  const first = [on('2026-12-02', '100.00'), on('2026-12-05', '50.00')]
  expect(buildInsights(first, '2026-12', now)).toMatchObject({ perPurchaseCents: 7500, monthlyAverageCents: null })
  expect(buildInsights([], '2026-12', now).perPurchaseCents).toBeNull()
  const one = [...first, on('2026-11-02', '200.00')]
  expect(buildInsights(one, '2026-12', now).monthlyAverageCents).toBe(20000)
  const many = [...first, on('2026-08-02', '999.00'), on('2026-09-02', '100.00'), on('2026-10-02', '200.00'), on('2026-11-02', '300.00'), on('2026-11-03', '30.00')]
  expect(buildInsights(many, '2026-12', now).monthlyAverageCents).toBe(Math.round((10000 + 20000 + 33000) / 3))
  // Meses vazios no meio não entram; o mês atual aberto nunca entra, nem ao olhar um mês futuro.
  const gap = [on('2026-06-02', '100.00'), on('2026-09-02', '300.00'), ...first]
  expect(buildInsights(gap, '2026-12', now).monthlyAverageCents).toBe(20000)
  expect(buildInsights(gap, '2027-01', now).monthlyAverageCents).toBe(Math.round((10000 + 30000) / 2))
})

test('builds the last six months only with purchases in at least two of them', () => {
  const now = at(2026, 12, 24)
  const one = [on('2026-12-02', '10.00')]
  expect(buildInsights(one, '2026-12', now).sixMonths).toBeNull()
  const two = [...one, on('2026-08-02', '20.00')]
  const bars = buildInsights(two, '2026-12', now).sixMonths!
  expect(bars.map((bar) => bar.month)).toEqual(['2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12'])
  expect(bars.map((bar) => bar.cents)).toEqual([0, 2000, 0, 0, 0, 1000])
  expect(bars.map((bar) => bar.partial)).toEqual([false, false, false, false, false, true])
  expect(buildInsights([...two, on('2026-07-02', '5.00')], '2026-08', now).sixMonths!.at(-1)).toMatchObject({ month: '2026-08', partial: false })
})

test('shows category differences against the previous window', () => {
  const now = at(2026, 12, 24)
  const all = [
    purchase('2026-11-05', [{ quantity: '1.000', unitPrice: '30.00' }, { quantity: '1.000', unitPrice: '10.00', product: bread }]),
    purchase('2026-11-27', [{ quantity: '1.000', unitPrice: '500.00' }]),
    purchase('2026-12-05', [{ quantity: '1.000', unitPrice: '50.00' }, { quantity: '1.000', unitPrice: '10.00', product: bread }]),
  ]
  const result = buildInsights(all, '2026-12', now)
  expect(result.categories.map((c) => [c.key, c.deltaCents])).toEqual([['dairy_eggs_deli', 2000], ['bakery', 0]])
  expect(buildInsights([all[2]], '2026-12', now).categories.map((c) => c.deltaCents)).toEqual([null, null])
})

test('markets carry the purchase count and the average per purchase', () => {
  const all = [on('2026-03-02', '10.00'), on('2026-03-03', '15.00'), on('2026-03-04', '7.00', { store: other })]
  const markets = buildInsights(all, '2026-03', at(2026, 12, 24)).markets
  expect(markets.map((m) => [m.key, m.cents, m.purchases, m.averageCents])).toEqual([[store.id, 2500, 2, 1250], [other.id, 700, 1, 700]])
})

test('ranks products by purchases and by spend, with ties by name', () => {
  const cheese = { id: '00000000-0000-4000-8000-000000000012', name: 'Cheese', category: 'dairy_eggs_deli', unit: 'kg' }
  const all = [
    purchase('2026-03-02', [{ quantity: '1.000', unitPrice: '1.00' }, { quantity: '1.000', unitPrice: '1.00' }, { quantity: '1.000', unitPrice: '50.00', product: bread }, { quantity: '1.000', unitPrice: '2.00', product: cheese }]),
    purchase('2026-03-03', [{ quantity: '1.000', unitPrice: '1.00' }, { quantity: '1.000', unitPrice: '2.00', product: cheese }]),
  ]
  const { products } = buildInsights(all, '2026-03', at(2026, 12, 24))
  expect(products.byCount.map((p) => [p.name, p.purchases])).toEqual([['Cheese', 2], ['Milk', 2], ['Bread', 1]])
  expect(products.bySpend.map((p) => [p.name, p.cents])).toEqual([['Bread', 5000], ['Cheese', 400], ['Milk', 300]])
  const many = Array.from({ length: 7 }, (_, i) => ({ ...product, id: `00000000-0000-4000-8000-00000000002${i}`, name: `P${i}` }))
  const seven = purchase('2026-03-02', many.map((p) => ({ quantity: '1.000', unitPrice: '1.00', product: p })))
  expect(buildInsights([seven], '2026-03', at(2026, 12, 24)).products.byCount.map((p) => p.name)).toEqual(['P0', 'P1', 'P2', 'P3', 'P4'])
})

// Feature 089: o gasto usa o total da compra (da nota ou dos itens); as categorias seguem só dos itens.
test('spends the receipt total and exposes what is not detailed', () => {
  const all = [
    purchase('2026-02-10', [{ quantity: '1.000', unitPrice: '50.00' }], { receiptTotal: '60.00' }),
    purchase('2026-03-10', [{ quantity: '1.000', unitPrice: '80.00' }], { receiptTotal: '100.00' }),
    purchase('2026-03-12', [{ quantity: '1.000', unitPrice: '30.00' }]),
  ]
  const result = buildInsights(all, '2026-03', new Date(2026, 3, 20))
  expect(result).toMatchObject({ totalCents: 13000, previousTotalCents: 6000, undetailedCents: 2000, purchaseCount: 2 })
  expect(result.perPurchaseCents).toBe(6500)
  expect(result.categories.reduce((sum, share) => sum + share.cents, 0) + result.undetailedCents).toBe(result.totalCents)
  expect(result.markets[0].cents).toBe(13000)
  expect(result.sixMonths?.find((bar) => bar.month === '2026-03')?.cents).toBe(13000)
  expect(result.products.bySpend[0].cents).toBe(11000)
})

test('a receipt discount is a negative difference and no difference means no line', () => {
  const discount = buildInsights([purchase('2026-03-10', [{ quantity: '1.000', unitPrice: '100.00' }], { receiptTotal: '90.50' })], '2026-03')
  expect(discount).toMatchObject({ totalCents: 9050, undetailedCents: -950 })
  const plain = buildInsights([purchase('2026-03-10', [{ quantity: '1.000', unitPrice: '100.00' }])], '2026-03')
  expect(plain.undetailedCents).toBe(0)
  const same = buildInsights([purchase('2026-03-10', [{ quantity: '1.000', unitPrice: '100.00' }], { receiptTotal: '100.00' })], '2026-03')
  expect(same.undetailedCents).toBe(0)
})
