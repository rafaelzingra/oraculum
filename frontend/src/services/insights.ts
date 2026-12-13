import { categoryLabel } from '../types/product'
import type { Purchase } from '../types/purchase'

/** Resumo do mês (Spec US1). Valores em centavos inteiros; variação em % inteira. */
export type Insights = {
  month: string
  previousMonth: string
  hasPurchases: boolean
  totalCents: number
  previousTotalCents: number
  /** Só existe com compras no mês anterior; `null` caso contrário. */
  variationPercent: number | null
  categories: Share[]
  markets: Share[]
  topProduct: { name: string; purchases: number } | null
  topMarket: { name: string; purchases: number } | null
}

/** Linha de gasto por categoria ou mercado; `percent` é inteiro e a soma pode diferir de 100. */
export type Share = { key: string; label: string; cents: number; percent: number }

const byLabel = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0)

function shares(totals: Map<string, { label: string; cents: number }>, total: number): Share[] {
  return [...totals].map(([key, { label, cents }]) => ({ key, label, cents, percent: total > 0 ? Math.round((cents * 100) / total) : 0 }))
    .sort((a, b) => b.cents - a.cents || byLabel(a.label, b.label) || byLabel(a.key, b.key))
}

function addTo(map: Map<string, { label: string; cents: number }>, key: string, label: string, cents: number) {
  const entry = map.get(key) ?? { label, cents: 0 }
  entry.cents += cents
  map.set(key, entry)
}

function mostFrequent(counts: Map<string, { name: string; purchases: number }>) {
  return [...counts].sort(([ka, a], [kb, b]) => b.purchases - a.purchases || byLabel(a.name, b.name) || byLabel(ka, kb))[0]?.[1] ?? null
}

const big = (value: string) => BigInt(value)

function decimalToScaled(value: string, scale: number): bigint {
  const [whole, fraction = ''] = value.split('.')
  return big(whole + fraction.padEnd(scale, '0').slice(0, scale))
}

/** Subtotal do item em centavos: quantidade (milésimos) × preço (centavos), meio para cima, como no backend. */
export function itemCents(quantity: string, unitPrice: string): number {
  return Number((decimalToScaled(quantity, 3) * decimalToScaled(unitPrice, 2) + big('500')) / big('1000'))
}

export function monthOf(date: string): string {
  return date.slice(0, 7)
}

export function currentMonth(now: Date = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

export function shiftMonth(month: string, delta: number): string {
  const [year, number] = month.split('-').map(Number)
  const index = year * 12 + (number - 1) + delta
  return `${String(Math.floor(index / 12)).padStart(4, '0')}-${String((index % 12) + 1).padStart(2, '0')}`
}

export function formatCents(cents: number): string {
  const whole = Math.floor(cents / 100)
  return `R$ ${whole.toLocaleString('pt-BR')},${String(cents % 100).padStart(2, '0')}`
}

export function purchaseCents(purchase: Purchase): number {
  return purchase.items.reduce((sum, item) => sum + itemCents(item.quantity, item.unitPrice), 0)
}

function monthTotal(purchases: Purchase[], month: string): number {
  return purchases.filter((purchase) => monthOf(purchase.date) === month).reduce((sum, purchase) => sum + purchaseCents(purchase), 0)
}

export function buildInsights(purchases: Purchase[], month: string): Insights {
  const previousMonth = shiftMonth(month, -1)
  const inMonth = purchases.filter((purchase) => monthOf(purchase.date) === month)
  const totalCents = monthTotal(purchases, month)
  const previousTotalCents = monthTotal(purchases, previousMonth)
  const hasPrevious = purchases.some((purchase) => monthOf(purchase.date) === previousMonth)
  const variationPercent = hasPrevious && previousTotalCents > 0
    ? Math.round(((totalCents - previousTotalCents) * 100) / previousTotalCents) : null
  const categoryTotals = new Map<string, { label: string; cents: number }>()
  const marketTotals = new Map<string, { label: string; cents: number }>()
  const productCounts = new Map<string, { name: string; purchases: number }>()
  const marketCounts = new Map<string, { name: string; purchases: number }>()
  for (const purchase of inMonth) {
    addTo(marketTotals, purchase.store.id, purchase.store.name, purchaseCents(purchase))
    const market = marketCounts.get(purchase.store.id) ?? { name: purchase.store.name, purchases: 0 }
    market.purchases++
    marketCounts.set(purchase.store.id, market)
    const seen = new Set<string>()
    for (const item of purchase.items) {
      addTo(categoryTotals, item.product.category, categoryLabel(item.product.category), itemCents(item.quantity, item.unitPrice))
      if (seen.has(item.product.id)) continue
      seen.add(item.product.id)
      const product = productCounts.get(item.product.id) ?? { name: item.product.name, purchases: 0 }
      product.purchases++
      productCounts.set(item.product.id, product)
    }
  }
  return {
    month, previousMonth, hasPurchases: inMonth.length > 0, totalCents, previousTotalCents, variationPercent,
    categories: shares(categoryTotals, totalCents), markets: shares(marketTotals, totalCents),
    topProduct: mostFrequent(productCounts), topMarket: mostFrequent(marketCounts),
  }
}

const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

export function monthLabel(month: string): string {
  const [year, number] = month.split('-').map(Number)
  return `${monthNames[number - 1]} ${year}`
}
