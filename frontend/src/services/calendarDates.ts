import type { BillReminder, CalendarEvent, SpecialDate } from '../types/calendar'
import { translate, type TranslationKey } from '../i18n/translate'

const MAX_DAYS = 62

const monthKeys: TranslationKey[] = ['month.january', 'month.february', 'month.march', 'month.april', 'month.may',
  'month.june', 'month.july', 'month.august', 'month.september', 'month.october', 'month.november', 'month.december']

/** Nome do mês (índice de 0 a 11) no idioma atual. */
export function monthName(index: number) {
  return translate(monthKeys[index])
}

const pad = (value: number) => String(value).padStart(2, '0')

/** YYYY-MM-DD da data local. */
export function dayKey(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** Soma dias a um YYYY-MM-DD sem depender de fuso ou horário de verão. */
export function addDays(key: string, days: number) {
  const [year, month, day] = key.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10)
}

export function monthKey(year: number, month: number) {
  return `${year}-${pad(month + 1)}-01`
}

/** Domingo em ou antes do dia 1 do mês (month de 0 a 11): primeiro dia da grade de seis semanas. */
export function gridStart(year: number, month: number) {
  const weekday = new Date(Date.UTC(year, month, 1)).getUTCDay()
  return addDays(monthKey(year, month), -weekday)
}

/** Dia (e compromisso) que um aviso pede para abrir no calendário (Feature 060). */
export type CalendarDestination = { day: string; eventId?: string }

/** Lê `#calendar?day=YYYY-MM-DD&event=<id>`; `null` sem um dia que exista. */
export function calendarDestination(hash: string): CalendarDestination | null {
  if (!hash.startsWith('#calendar?')) return null
  const params = new URLSearchParams(hash.slice('#calendar?'.length))
  const day = params.get('day')
  if (!day || !/^\d{4}-\d{2}-\d{2}$/.test(day) || Number.isNaN(Date.parse(day)) || addDays(day, 0) !== day) return null
  return { day, eventId: params.get('event') ?? undefined }
}

/** Cada dia (YYYY-MM-DD) que o evento ocupa; fim exclusivo nos de dia inteiro. */
export function eventDays(event: CalendarEvent): string[] {
  const first = event.start.slice(0, 10)
  let last = event.end.slice(0, 10)
  if (event.allDay || (last > first && event.end.slice(11, 16) === '00:00')) last = addDays(last, -1)
  if (last < first) last = first
  const days: string[] = []
  for (let day = first; day <= last && days.length < MAX_DAYS; day = addDays(day, 1)) days.push(day)
  return days
}

/** O lápis só cabe em evento de um dia e com fim depois do início (o fim às 00:00 o `PUT` do backend recusaria). */
export function canEditEvent(event: CalendarEvent): boolean {
  if (eventDays(event).length > 1) return false
  return event.allDay || event.end.slice(11, 16) > event.start.slice(11, 16)
}

export function groupByDay(events: CalendarEvent[]) {
  const byDay = new Map<string, CalendarEvent[]>()
  for (const event of events) {
    for (const day of eventDays(event)) byDay.set(day, [...(byDay.get(day) ?? []), event])
  }
  for (const list of byDay.values()) {
    list.sort((a, b) => Number(b.allDay) - Number(a.allDay) || a.start.localeCompare(b.start))
  }
  return byDay
}

/** Datas especiais por dia, na ordem recebida (aniversários antes de feriados). */
export function specialByDay(dates: SpecialDate[]) {
  const byDay = new Map<string, SpecialDate[]>()
  for (const item of dates) byDay.set(item.date, [...(byDay.get(item.date) ?? []), item])
  return byDay
}

/** Emoji da marca do dia: do primeiro compromisso não feito (dia inteiro antes, depois por horário) ou, com todos feitos, do primeiro. */
export function dayEventEmoji(events: CalendarEvent[]): string | undefined {
  return (events.find((event) => !event.done) ?? events[0])?.emoji || undefined
}

export function timeLabel(event: CalendarEvent) {
  return event.allDay ? translate('calendar.all_day') : `${event.start.slice(11, 16)} - ${event.end.slice(11, 16)}`
}

export function dayLabel(key: string) {
  const [year, month, day] = key.split('-').map(Number)
  return translate('calendar.day_label', { day, month: monthName(month - 1), year })
}

/** Dia do mês (month de 0 a 11) em que a conta vence: `min(dueDay, último dia do mês)`. */
export function billDay(year: number, month: number, dueDay: number) {
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
  return Math.min(dueDay, lastDay)
}

/** Para cada dia (YYYY-MM-DD) de `days`, as contas que vencem nele, por nome. Cada dia usa o seu próprio mês. */
export function billsByDay(days: string[], bills: BillReminder[]) {
  const byDay = new Map<string, BillReminder[]>()
  for (const day of days) {
    const [year, month, date] = day.split('-').map(Number)
    const due = bills.filter((bill) => billDay(year, month - 1, bill.dueDay) === date)
    if (due.length > 0) byDay.set(day, [...due].sort((a, b) => a.name.localeCompare(b.name)))
  }
  return byDay
}
