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
  return { month, previousMonth, hasPurchases: inMonth.length > 0, totalCents, previousTotalCents, variationPercent }
}

const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

export function monthLabel(month: string): string {
  const [year, number] = month.split('-').map(Number)
  return `${monthNames[number - 1]} ${year}`
}
