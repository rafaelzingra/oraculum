import type { CalendarEvent } from '../types/calendar'
import type { PantryItem } from '../types/pantry'
import type { ShoppingListItem } from '../types/shoppingList'
import type { Purchase } from '../types/purchase'
import type { AgendaItemData } from '../components/eventEmoji'
import type { BillReminder, SpecialDate } from '../types/calendar'
import type { FamilyMember } from '../types/member'
import { addDays, billDay, eventDays, monthName } from './calendarDates'
import { translate } from '../i18n/translate'
import { listBillReminders } from './billReminders'
import { listCalendarEvents, listSpecialDates } from './calendar'
import { buildInsights, currentMonth, formatCents } from './insights'
import { listFamilyMembers } from './member'
import { listPantry } from './pantry'
import { listPurchases } from './purchase'
import { listShoppingList } from './shoppingList'

/** Resultado de um bloco do dashboard; nenhuma leitura lança (Solutions, Frontend). */
export type Block<T> =
  | { state: 'ok'; value: T }
  | { state: 'error'; message: string }
  | { state: 'notConnected' }
  | { state: 'reconnect' }

export const UPCOMING_DAYS = 7
export const NEXT_EVENTS_LIMIT = 5

export type NextEvent = { id: string; title: string; dayLabel: string; timeLabel: string }
export type EventsSummary = { count: number; next: NextEvent[] }
export type PantrySummary = { count: number; outOfStock: number }
export type SpentSummary = { total: string; variationPercent: number | null }

export type Dashboard = {
  events: Block<EventsSummary>
  list: Block<number>
  pantry: Block<PantrySummary>
  spent: Block<SpentSummary>
}

/** YYYY-MM-DD de hoje em America/Sao_Paulo, como o Calendar. */
export function todayKey(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
}

/** Primeiro dia do evento a contar a partir de hoje: em curso desde antes de hoje vale "hoje". */
function effectiveDay(event: CalendarEvent, today: string): string | null {
  const days = eventDays(event)
  const last = days[days.length - 1]
  if (last < today) return null
  const first = days[0]
  return first < today ? today : first
}

export function dayLabelFor(day: string, today: string): string {
  if (day === today) return translate('dashboard.today')
  if (day === addDays(today, 1)) return translate('dashboard.tomorrow')
  const [, month, number] = day.split('-').map(Number)
  return `${number} ${monthName(month - 1).slice(0, 3)}`
}

export function timeLabelFor(event: CalendarEvent): string {
  return event.allDay ? translate('calendar.all_day') : event.start.slice(11, 16)
}

export function summarizeEvents(events: CalendarEvent[], today: string): EventsSummary {
  const dated = events.flatMap((event) => {
    const day = effectiveDay(event, today)
    return day === null ? [] : [{ event, day }]
  })
  dated.sort((a, b) => a.day.localeCompare(b.day) || Number(b.event.allDay) - Number(a.event.allDay)
    || a.event.start.localeCompare(b.event.start))
  return {
    count: dated.length,
    next: dated.slice(0, NEXT_EVENTS_LIMIT).map(({ event, day }) => ({
      id: event.id, title: event.title, dayLabel: dayLabelFor(day, today), timeLabel: timeLabelFor(event),
    })),
  }
}

export const countNecessary = (items: ShoppingListItem[]) => items.filter((item) => item.status === 'necessary').length

export function summarizePantry(items: PantryItem[]): PantrySummary {
  const needed = items.filter((item) => item.status === 'running_low' || item.status === 'out_of_stock')
  return { count: needed.length, outOfStock: needed.filter((item) => item.status === 'out_of_stock').length }
}

export function summarizeSpent(purchases: Purchase[], month: string = currentMonth()): SpentSummary {
  const insights = buildInsights(purchases, month)
  return { total: formatCents(insights.totalCents), variationPercent: insights.variationPercent }
}

export async function loadEvents(now: Date = new Date()): Promise<Block<EventsSummary>> {
  const today = todayKey(now)
  const result = await listCalendarEvents(today, addDays(today, UPCOMING_DAYS))
  if (result.ok) return { state: 'ok', value: summarizeEvents(result.events, today) }
  if (result.notConnected) return { state: 'notConnected' }
  if (result.reconnectRequired) return { state: 'reconnect' }
  return { state: 'error', message: result.message }
}

export async function loadList(): Promise<Block<number>> {
  const result = await listShoppingList()
  return result.ok ? { state: 'ok', value: countNecessary(result.items) } : { state: 'error', message: result.message }
}

export async function loadPantry(): Promise<Block<PantrySummary>> {
  const result = await listPantry()
  return result.ok ? { state: 'ok', value: summarizePantry(result.items) } : { state: 'error', message: result.message }
}

export async function loadSpent(): Promise<Block<SpentSummary>> {
  const result = await listPurchases()
  return result.ok ? { state: 'ok', value: summarizeSpent(result.purchases) } : { state: 'error', message: result.message }
}

/** As quatro leituras em paralelo, cada uma com o seu resultado. */
export async function loadDashboard(): Promise<Dashboard> {
  const [events, list, pantry, spent] = await Promise.all([loadEvents(), loadList(), loadPantry(), loadSpent()])
  return { events, list, pantry, spent }
}

export async function loadMembers(): Promise<Block<FamilyMember[]>> {
  const result = await listFamilyMembers()
  return result.ok ? { state: 'ok', value: result.members } : { state: 'error', message: result.message }
}

function agendaOrder(a: AgendaItemData, b: AgendaItemData): number {
  return a.day.localeCompare(b.day) || Number(a.timeLabel !== undefined) - Number(b.timeLabel !== undefined)
    || (a.timeLabel ?? '').localeCompare(b.timeLabel ?? '') || a.title.localeCompare(b.title)
}

/** Itens de hoje e amanhã das três fontes: dia inteiro antes de com horário, hoje antes de amanhã. */
export function buildToday(events: CalendarEvent[], dates: SpecialDate[], bills: BillReminder[], today: string): AgendaItemData[] {
  const days = [today, addDays(today, 1)]
  const items: AgendaItemData[] = []
  for (const event of events) {
    const day = effectiveDay(event, today)
    if (day === null || !days.includes(day)) continue
    items.push({ kind: 'event', id: event.id, title: event.title, day, timeLabel: event.allDay ? undefined : event.start.slice(11, 16) })
  }
  for (const date of dates) {
    if (!days.includes(date.date)) continue
    const kind = date.kind === 'BIRTHDAY' ? 'birthday' : 'holiday'
    items.push({ kind, id: `${kind}-${date.date}-${date.title}`, title: date.title, day: date.date })
  }
  for (const day of days) {
    const [year, month, number] = day.split('-').map(Number)
    for (const bill of bills) {
      if (billDay(year, month - 1, bill.dueDay) === number) items.push({ kind: 'bill', id: `${bill.id}-${day}`, title: bill.name, day })
    }
  }
  return items.sort(agendaOrder)
}

/**
 * "Hoje na família": eventos, aniversários, feriados e contas de hoje e amanhã.
 * Calendar desconectado ou a reconectar vale como sem eventos; só erra se as três leituras falharem (Grill Q11, Q13).
 */
export async function loadToday(now: Date = new Date()): Promise<Block<AgendaItemData[]>> {
  const today = todayKey(now)
  const [events, dates, bills] = await Promise.all([
    listCalendarEvents(today, addDays(today, 2)), listSpecialDates(today, addDays(today, 2)), listBillReminders(),
  ])
  const calendarFailed = !events.ok && !events.notConnected && !events.reconnectRequired
  if (calendarFailed && !dates.ok && !bills.ok) return { state: 'error', message: events.message }
  return {
    state: 'ok',
    value: buildToday(events.ok ? events.events : [], dates.ok ? dates.dates : [], bills.ok ? bills.bills : [], today),
  }
}
