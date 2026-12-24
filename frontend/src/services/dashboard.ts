import type { CalendarEvent } from '../types/calendar'
import type { PantryItem } from '../types/pantry'
import type { ShoppingListItem } from '../types/shoppingList'
import type { Purchase } from '../types/purchase'
import type { AgendaItemData } from '../components/eventEmoji'
import type { BillReminder, SpecialDate } from '../types/calendar'
import type { FamilyMember } from '../types/member'
import { agendaOrder, billItem, effectiveDay, eventItem, nextBillDay, specialItem } from './agenda'
import { addDays, dayKey, monthName } from './calendarDates'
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
/** Períodos de "Próximos eventos", em dias depois de hoje (Feature 058). */
export const SOON_DAYS = 3
export const LATER_DAYS = 30

export type EventsSummary = { count: number }
export type Agenda = { today: AgendaItemData[]; soon: AgendaItemData[]; later: AgendaItemData[] }
export type AgendaView = Agenda & { calendar: 'ok' | 'notConnected' | 'reconnect'; calendarError?: string }
export type PantrySummary = { count: number; outOfStock: number }
export type SpentSummary = { total: string; variationPercent: number | null; partial: boolean; cutoffDay: number }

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

export function dayLabelFor(day: string, today: string): string {
  if (day === today) return translate('dashboard.today')
  if (day === addDays(today, 1)) return translate('dashboard.tomorrow')
  const [, month, number] = day.split('-').map(Number)
  return `${number} ${monthName(month - 1).slice(0, 3)}`
}

export function summarizeEvents(events: CalendarEvent[], today: string): EventsSummary {
  return { count: events.filter((event) => effectiveDay(event, today) !== null).length }
}

export const countNecessary = (items: ShoppingListItem[]) => items.filter((item) => item.status === 'necessary').length

export function summarizePantry(items: PantryItem[]): PantrySummary {
  const needed = items.filter((item) => item.status === 'running_low' || item.status === 'out_of_stock')
  return { count: needed.length, outOfStock: needed.filter((item) => item.status === 'out_of_stock').length }
}

export function summarizeSpent(purchases: Purchase[], month: string = currentMonth(), now: Date = new Date()): SpentSummary {
  const insights = buildInsights(purchases, month, now)
  return { total: formatCents(insights.totalCents), variationPercent: insights.variationPercent, partial: insights.partial, cutoffDay: insights.cutoffDay }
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

/**
 * Separa hoje, os próximos 3 dias e o que vem mais adiante (até 30 dias), sem repetir item:
 * compromisso pelo primeiro dia a contar de hoje, data especial pela data e conta só pela próxima ocorrência.
 */
export function buildAgenda(events: CalendarEvent[], dates: SpecialDate[], bills: BillReminder[], today: string): Agenda {
  const items: AgendaItemData[] = []
  for (const event of events) {
    const day = effectiveDay(event, today)
    if (day !== null) items.push(eventItem(event, day))
  }
  for (const date of dates) items.push(specialItem(date))
  for (const bill of bills) items.push(billItem(bill, nextBillDay(bill, today)))
  items.sort(agendaOrder)
  const soonEnd = addDays(today, SOON_DAYS)
  const laterEnd = addDays(today, LATER_DAYS)
  return {
    today: items.filter((item) => item.day === today),
    soon: items.filter((item) => item.day > today && item.day <= soonEnd),
    later: items.filter((item) => item.day > soonEnd && item.day <= laterEnd),
  }
}

/**
 * Hoje e próximos eventos numa leitura só. Calendar desconectado ou a reconectar vale como sem eventos;
 * só erra se as três leituras falharem (Grill Q11, Q13 da 031).
 */
export async function loadAgenda(now: Date = new Date()): Promise<Block<AgendaView>> {
  // "Hoje" é a data do aparelho (Feature 058).
  const today = dayKey(now)
  const end = addDays(today, LATER_DAYS + 1)
  const [events, dates, bills] = await Promise.all([
    listCalendarEvents(today, end), listSpecialDates(today, end), listBillReminders(),
  ])
  const calendar = events.ok ? 'ok' : events.notConnected ? 'notConnected' : events.reconnectRequired ? 'reconnect' : 'ok'
  const calendarError = !events.ok && !events.notConnected && !events.reconnectRequired ? events.message : undefined
  if (calendarError !== undefined && !dates.ok && !bills.ok) return { state: 'error', message: calendarError }
  return {
    state: 'ok',
    value: {
      ...buildAgenda(events.ok ? events.events : [], dates.ok ? dates.dates : [], bills.ok ? bills.bills : [], today),
      calendar,
      calendarError,
    },
  }
}
