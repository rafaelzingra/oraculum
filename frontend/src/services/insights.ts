import { categoryLabel } from '../types/product'
import { translate } from '../i18n/translate'
import { monthName } from './calendarDates'
import { formatMoney } from '../i18n/format'
import type { Purchase } from '../types/purchase'

/** Resumo do mês (Spec US1). Valores em centavos inteiros; variação em % inteira. */
export type Insights = {
  month: string
  previousMonth: string
  hasPurchases: boolean
  /** Total do mês inteiro. */
  totalCents: number
  /** Total do mês anterior na janela de comparação. */
  previousTotalCents: number
  /** Só existe com compras na janela do mês anterior; `null` caso contrário. */
  variationPercent: number | null
  /** Mês em andamento: compara 1 a `cutoffDay`; mês fechado: os meses inteiros. */
  partial: boolean
  cutoffDay: number
  /** Compras do mês (na janela, no mês em andamento). */
  purchaseCount: number
  purchaseCountDelta: number | null
  perPurchaseCents: number | null
  monthlyAverageCents: number | null
  /** Os seis meses até `month`; `null` com compras em menos de dois deles. */
  sixMonths: MonthBar[] | null
  categories: CategoryShare[]
  /** Total do mês menos as categorias: positivo é "Não detalhado", negativo é "Desconto da nota" (Feature 089). */
  undetailedCents: number
  markets: MarketShare[]
  products: { byCount: ProductRow[]; bySpend: ProductRow[] }
  aboveUsual: AboveUsual[]
}

export type MonthBar = { month: string; cents: number; hasPurchases: boolean; partial: boolean }
export type CategoryShare = Share & { deltaCents: number | null }
export type MarketShare = Share & { purchases: number; averageCents: number }
export type ProductRow = { id: string; name: string; category: string; purchases: number; cents: number }

export type AboveUsual = { id: string; name: string; unit: string; quantity: string; average: string; ratio: number }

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

/** "Igual" citando a janela comparada: 1 a N do mês anterior no mês em andamento, o mês anterior inteiro nos demais. */
export function sameText(partial: boolean, cutoffDay: number, previousMonth: string): string {
  if (!partial) return translate('dashboard.same_month')
  return translate('insights.same_window', { day: cutoffDay, month: monthName(Number(previousMonth.slice(5, 7)) - 1) })
}

/** Texto da variação: diz a janela comparada (mês em andamento ou mês anterior inteiro). Sem variação, `undefined`. */
export function variationText(percent: number | null, partial: boolean, cutoffDay: number, previousMonth: string): string | undefined {
  if (percent === null) return undefined
  if (percent === 0) return sameText(partial, cutoffDay, previousMonth)
  const signed = `${percent > 0 ? '+' : ''}${percent}`
  if (!partial) return translate('dashboard.vs_closed', { percent: signed })
  return translate('dashboard.vs_window', { percent: signed, day: cutoffDay, month: monthName(Number(previousMonth.slice(5, 7)) - 1) })
}

export function formatCents(cents: number): string {
  return formatMoney(cents / 100)
}

/** Valor da compra em centavos: o total do backend (da nota ou dos itens), exato (Feature 089). */
export function purchaseCents(purchase: Purchase): number {
  return signedCents(purchase.total)
}

/** Diferença da compra entre o total e os itens, em centavos com sinal. */
export function undetailedOf(purchase: Purchase): number {
  return signedCents(purchase.undetailed)
}

function signedCents(value: string): number {
  const negative = value.startsWith('-')
  const cents = Number(decimalToScaled(negative ? value.slice(1) : value, 2))
  return negative ? -cents : cents
}

function monthPurchases(purchases: Purchase[], month: string): Purchase[] {
  return purchases.filter((purchase) => monthOf(purchase.date) === month)
}

const sumCents = (purchases: Purchase[]) => purchases.reduce((sum, purchase) => sum + purchaseCents(purchase), 0)

function daysInMonth(month: string): number {
  const [year, number] = month.split('-').map(Number)
  return new Date(year, number, 0).getDate()
}

const dayOf = (date: string) => Number(date.slice(8, 10))

/** Janela de comparação (Solutions, Regras dos números): os mesmos dias no mês em andamento, o mês inteiro nos demais. */
export type ComparisonWindow = { partial: boolean; cutoffDay: number }

export function comparisonWindow(month: string, now: Date = new Date()): ComparisonWindow {
  const previousDays = daysInMonth(shiftMonth(month, -1))
  if (month === currentMonth(now)) return { partial: true, cutoffDay: Math.min(now.getDate(), previousDays) }
  return { partial: false, cutoffDay: previousDays }
}

const inWindow = (purchases: Purchase[], window: ComparisonWindow) =>
  window.partial ? purchases.filter((purchase) => dayOf(purchase.date) <= window.cutoffDay) : purchases

export type MonthComparison = ComparisonWindow & {
  currentCents: number
  previousCents: number
  variationPercent: number | null
  currentCount: number
  previousCount: number
  countDelta: number | null
}

/** Compara o mês com o anterior na mesma janela de dias; usada pelo Painel e por Análises (SC-003). */
export function compareMonths(purchases: Purchase[], month: string, now: Date = new Date()): MonthComparison {
  const window = comparisonWindow(month, now)
  const current = inWindow(monthPurchases(purchases, month), window)
  const previous = inWindow(monthPurchases(purchases, shiftMonth(month, -1)), window)
  const currentCents = sumCents(current)
  const previousCents = sumCents(previous)
  return {
    ...window, currentCents, previousCents, currentCount: current.length, previousCount: previous.length,
    variationPercent: previous.length > 0 && previousCents > 0 ? Math.round(((currentCents - previousCents) * 100) / previousCents) : null,
    countDelta: previous.length > 0 ? current.length - previous.length : null,
  }
}

/** Média dos totais dos até três meses fechados mais recentes antes de `month`, só os que têm compras. */
function monthlyAverage(purchases: Purchase[], month: string, now: Date): number | null {
  const limit = currentMonth(now) < month ? currentMonth(now) : month
  const totals = new Map<string, number>()
  for (const purchase of purchases) {
    const key = monthOf(purchase.date)
    if (key < limit) totals.set(key, (totals.get(key) ?? 0) + purchaseCents(purchase))
  }
  const recent = [...totals].sort(([a], [b]) => byLabel(b, a)).slice(0, 3).map(([, cents]) => cents)
  return recent.length === 0 ? null : Math.round(recent.reduce((a, b) => a + b, 0) / recent.length)
}

function sixMonths(purchases: Purchase[], month: string, now: Date): MonthBar[] | null {
  const bars = [-5, -4, -3, -2, -1, 0].map((delta) => {
    const key = shiftMonth(month, delta)
    const inMonth = monthPurchases(purchases, key)
    return { month: key, cents: sumCents(inMonth), hasPurchases: inMonth.length > 0, partial: key === currentMonth(now) }
  })
  return bars.filter((bar) => bar.hasPurchases).length >= 2 ? bars : null
}

function categoryTotals(purchases: Purchase[]) {
  const totals = new Map<string, { label: string; cents: number }>()
  for (const purchase of purchases) {
    for (const item of purchase.items) addTo(totals, item.product.category, categoryLabel(item.product.category), itemCents(item.quantity, item.unitPrice))
  }
  return totals
}

function productRows(purchases: Purchase[]): { byCount: ProductRow[]; bySpend: ProductRow[] } {
  const rows = new Map<string, ProductRow>()
  for (const purchase of purchases) {
    const seen = new Set<string>()
    for (const item of purchase.items) {
      const row = rows.get(item.product.id) ?? { id: item.product.id, name: item.product.name, category: item.product.category, purchases: 0, cents: 0 }
      if (!seen.has(item.product.id)) row.purchases++
      seen.add(item.product.id)
      row.cents += itemCents(item.quantity, item.unitPrice)
      rows.set(item.product.id, row)
    }
  }
  const ties = (a: ProductRow, b: ProductRow) => byLabel(a.name, b.name) || byLabel(a.id, b.id)
  return {
    byCount: [...rows.values()].sort((a, b) => b.purchases - a.purchases || ties(a, b)).slice(0, 5),
    bySpend: [...rows.values()].sort((a, b) => b.cents - a.cents || ties(a, b)).slice(0, 5),
  }
}

export function buildInsights(purchases: Purchase[], month: string, now: Date = new Date()): Insights {
  const previousMonth = shiftMonth(month, -1)
  const inMonth = monthPurchases(purchases, month)
  const totalCents = sumCents(inMonth)
  const comparison = compareMonths(purchases, month, now)
  const window = { partial: comparison.partial, cutoffDay: comparison.cutoffDay }
  const previousWindow = inWindow(monthPurchases(purchases, previousMonth), window)
  const previousByCategory = categoryTotals(previousWindow)
  const currentByCategory = categoryTotals(inWindow(inMonth, window))
  const marketTotals = new Map<string, { label: string; cents: number }>()
  const marketCounts = new Map<string, number>()
  for (const purchase of inMonth) {
    addTo(marketTotals, purchase.store.id, purchase.store.name, purchaseCents(purchase))
    marketCounts.set(purchase.store.id, (marketCounts.get(purchase.store.id) ?? 0) + 1)
  }
  const categories = shares(categoryTotals(inMonth), totalCents).map((share) => ({
    ...share,
    deltaCents: previousWindow.length > 0 ? (currentByCategory.get(share.key)?.cents ?? 0) - (previousByCategory.get(share.key)?.cents ?? 0) : null,
  }))
  const markets = shares(marketTotals, totalCents).map((share) => {
    const count = marketCounts.get(share.key) ?? 0
    return { ...share, purchases: count, averageCents: count > 0 ? Math.round(share.cents / count) : 0 }
  })
  return {
    month, previousMonth, hasPurchases: inMonth.length > 0, totalCents, previousTotalCents: comparison.previousCents,
    variationPercent: comparison.variationPercent, ...window,
    purchaseCount: comparison.currentCount, purchaseCountDelta: comparison.countDelta,
    perPurchaseCents: inMonth.length > 0 ? Math.round(totalCents / inMonth.length) : null,
    monthlyAverageCents: monthlyAverage(purchases, month, now),
    sixMonths: sixMonths(purchases, month, now),
    categories, undetailedCents: inMonth.reduce((sum, purchase) => sum + undetailedOf(purchase), 0),
    markets, products: productRows(inMonth),
    aboveUsual: buildAboveUsual(purchases, month),
  }
}

export function monthLabel(month: string): string {
  const [year, number] = month.split('-').map(Number)
  return translate('calendar.month_year', { month: monthName(number - 1), year })
}

/** Quantidade em milésimos como texto curto ("2", "1.5", "0.333"). */
export function formatMilli(milli: number): string {
  const whole = Math.floor(milli / 1000)
  const fraction = String(milli % 1000).padStart(3, '0').replace(/0+$/, '')
  return fraction ? `${whole}.${fraction}` : String(whole)
}

const ABOVE_USUAL_RATIO = 1.5
const ABOVE_USUAL_MIN_MONTHS = 2

/** Grill Q6: quantidade do mês contra a média dos meses anteriores com compra (mínimo de 2 meses). */
function buildAboveUsual(purchases: Purchase[], month: string): AboveUsual[] {
  const products = new Map<string, { name: string; unit: string; months: Map<string, number> }>()
  for (const purchase of purchases) {
    if (monthOf(purchase.date) > month) continue
    for (const item of purchase.items) {
      const entry = products.get(item.product.id) ?? { name: item.product.name, unit: item.product.unit, months: new Map<string, number>() }
      entry.months.set(monthOf(purchase.date), (entry.months.get(monthOf(purchase.date)) ?? 0) + Number(decimalToScaled(item.quantity, 3)))
      if (monthOf(purchase.date) === month) { entry.name = item.product.name; entry.unit = item.product.unit }
      products.set(item.product.id, entry)
    }
  }
  const result: AboveUsual[] = []
  for (const [id, entry] of products) {
    const current = entry.months.get(month)
    const earlier = [...entry.months].filter(([key]) => key < month).map(([, quantity]) => quantity)
    if (!current || earlier.length < ABOVE_USUAL_MIN_MONTHS) continue
    const average = earlier.reduce((a, b) => a + b, 0) / earlier.length
    if (average <= 0 || current / average < ABOVE_USUAL_RATIO) continue
    result.push({ id, name: entry.name, unit: entry.unit, quantity: formatMilli(current), average: formatMilli(Math.round(average)), ratio: current / average })
  }
  return result.sort((a, b) => b.ratio - a.ratio || byLabel(a.name, b.name) || byLabel(a.id, b.id))
}
