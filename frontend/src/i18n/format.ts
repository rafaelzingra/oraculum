import { getLanguage } from './currentLanguage'

function locale(): string {
  return getLanguage() === 'en' ? 'en-US' : 'pt-BR'
}

function toDate(value: Date | string): Date {
  if (value instanceof Date) return value
  // "YYYY-MM-DD" é um dia, sem fuso: evita voltar um dia em fusos negativos.
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00`) : new Date(value)
}

/** Data curta: 25/12/2026 (pt) ou 12/25/2026 (en). */
export function formatDate(value: Date | string): string {
  return new Intl.DateTimeFormat(locale(), { year: 'numeric', month: '2-digit', day: '2-digit' }).format(toDate(value))
}

export function formatTime(value: Date | string): string {
  return new Intl.DateTimeFormat(locale(), { hour: '2-digit', minute: '2-digit' }).format(toDate(value))
}

export function formatMonthYear(value: Date | string): string {
  return new Intl.DateTimeFormat(locale(), { month: 'long', year: 'numeric' }).format(toDate(value))
}

export function formatWeekday(value: Date | string, style: 'long' | 'short' = 'long'): string {
  return new Intl.DateTimeFormat(locale(), { weekday: style }).format(toDate(value))
}

/** Dia da semana curto, dia e mês: "sáb, 20/12" (pt) ou "Sat, 12/20" (en). */
export function formatShortDate(value: Date | string): string {
  const date = new Intl.DateTimeFormat(locale(), { day: '2-digit', month: '2-digit' }).format(toDate(value))
  return `${formatWeekday(value, 'short').replace('.', '')}, ${date}`
}

/** Data por extenso: "domingo, 13 de dezembro" (pt) ou "Sunday, December 13" (en). */
export function formatLongDate(value: Date | string): string {
  return new Intl.DateTimeFormat(locale(), { weekday: 'long', day: 'numeric', month: 'long' }).format(toDate(value))
}

export function formatNumber(value: number, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(locale(), options).format(value)
}

/** Valor em reais; sempre com o prefixo "R$" nos dois idiomas. */
export function formatMoney(value: number): string {
  const number = new Intl.NumberFormat(locale(), { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value)
  return `R$ ${number}`
}

/** Decimal vindo da API como texto ("1.500"): troca só o separador, sem arredondar. */
export function formatDecimalText(value: string): string {
  return getLanguage() === 'en' ? value : value.replace('.', ',')
}

/** Valor em reais com até 4 casas, para preço unitário de cupom. */
export function formatMoneyPrecise(value: number): string {
  const number = new Intl.NumberFormat(locale(), { minimumFractionDigits: 2, maximumFractionDigits: 4 }).format(value)
  return `R$ ${number}`
}
