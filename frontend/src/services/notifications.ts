import { formatShortDate } from '../i18n/format'
import { translate } from '../i18n/translate'
import type { BillReminder, CalendarEvent, SpecialDate } from '../types/calendar'
import type { PantryItem } from '../types/pantry'
import type { ShoppingListItem, ShoppingSuggestion } from '../types/shoppingList'
import { listBillReminders } from './billReminders'
import { listCalendarEvents, listSpecialDates } from './calendar'
import { addDays, billDay, eventDays } from './calendarDates'
import { todayKey } from './dashboard'
import { fetchNotificationReads } from './notificationReads'
import { listPantry } from './pantry'
import { fetchSuggestions, listShoppingList } from './shoppingList'

/** Janela de avisos: de hoje a hoje + 7 dias, em America/Sao_Paulo (Feature 047). */
export const NOTIFICATION_WINDOW_DAYS = 7
export const MAX_KEY_LENGTH = 200

/** Tipos na ordem de desempate da lista. */
export const notificationTypes = ['event', 'special', 'bill', 'list', 'pantry', 'suggestion'] as const
export type NotificationType = typeof notificationTypes[number]
/** Feature 060: compromisso, aniversário, feriado e conta levam o dia (e o compromisso) no endereço. */
export type NotificationTarget = '#calendar' | `#calendar?${string}` | '#shopping-list' | '#pantry'

export type AppNotification = {
  key: string
  type: NotificationType
  title: string
  /** Dia de referência YYYY-MM-DD (America/Sao_Paulo): o dia do fato, ou o dia em que o item da lista foi adicionado. */
  day: string
  /** Rótulo de data; ausente em estoque baixo e sugestão. */
  when?: string
  /** Data (e horário) do fato; só em compromisso, aniversário, feriado e conta (Feature 060). */
  dateLabel?: string
  /** Id do compromisso no Google; só em `event`. */
  eventId?: string
  /** Epoch do item da lista, só para o desempate dentro do tipo. */
  addedAt?: number
  target: NotificationTarget
  read: boolean
}

/** Dados de cada leitura; `undefined` quando a leitura não trouxe dados (falha, sem calendário). */
export type NotificationSources = {
  events?: CalendarEvent[]
  specialDates?: SpecialDate[]
  bills?: BillReminder[]
  list?: ShoppingListItem[]
  pantry?: PantryItem[]
  suggestions?: ShoppingSuggestion[]
}

const targets: Record<NotificationType, NotificationTarget> = {
  event: '#calendar',
  special: '#calendar',
  bill: '#calendar',
  list: '#shopping-list',
  suggestion: '#shopping-list',
  pantry: '#pantry',
}

/** 00:00 de America/Sao_Paulo (sem horário de verão desde 2019) do YYYY-MM-DD, em ms. */
export function startOfDay(day: string): number {
  return Date.parse(`${day}T00:00:00-03:00`)
}

const DAY_MS = 24 * 60 * 60 * 1000

function daysBetween(from: string, to: string): number {
  return Math.round((startOfDay(to) - startOfDay(from)) / DAY_MS)
}

/** Rótulo de data: fato de hoje ou futuro ("hoje", "amanhã", "em N dias") ou item da lista no passado ("hoje", "ontem", "há N dias"). */
function whenLabel(day: string, today: string, past: boolean): string {
  if (past) {
    const days = Math.max(0, daysBetween(day, today))
    if (days === 0) return translate('notifications.ago_today')
    if (days === 1) return translate('notifications.ago_yesterday')
    return translate('notifications.ago_days', { count: days })
  }
  const days = Math.max(0, daysBetween(today, day))
  if (days === 0) return translate('notifications.when_today')
  if (days === 1) return translate('notifications.when_tomorrow')
  return translate('notifications.when_days', { count: days })
}

export function buildNotifications(
  sources: NotificationSources,
  readKeys: ReadonlySet<string>,
  now: Date = new Date(),
): AppNotification[] {
  const today = todayKey(now)
  const last = addDays(today, NOTIFICATION_WINDOW_DAYS)
  const inWindow = (day: string) => day >= today && day <= last
  const result: AppNotification[] = []
  const add = (type: NotificationType, key: string, title: string, day: string, extra: { when?: string; dateLabel?: string; eventId?: string; addedAt?: number } = {}) => {
    const bounded = key.slice(0, MAX_KEY_LENGTH)
    let target = targets[type]
    if (target === '#calendar') {
      const event = extra.eventId === undefined ? '' : `&event=${encodeURIComponent(extra.eventId)}`
      target = `#calendar?day=${day}${event}`
    }
    result.push({ key: bounded, type, title, day, ...extra, target, read: readKeys.has(bounded) })
  }
  const future = (day: string, time?: string) => ({
    when: whenLabel(day, today, false),
    dateLabel: time ? `${formatShortDate(day)} ${translate('notifications.at')} ${time}` : formatShortDate(day),
  })

  for (const event of sources.events ?? []) {
    if (event.done) continue
    const days = eventDays(event)
    const day = days.find(inWindow)
    if (day === undefined) continue
    // Vários dias: o horário de início só aparece no dia em que começa.
    const time = !event.allDay && days[0] === day ? event.start.slice(11, 16) : undefined
    add('event', `event:${event.id}:${days[0]}`, translate('notifications.event', { title: event.title }), day,
      { ...future(day, time), eventId: event.id })
  }

  for (const item of sources.specialDates ?? []) {
    if (!inWindow(item.date)) continue
    add('special', `special:${item.date}:${item.kind}:${item.title}`,
      translate('notifications.special', { title: item.title }), item.date, future(item.date))
  }

  const months = new Set([today.slice(0, 7), last.slice(0, 7)])
  for (const bill of sources.bills ?? []) {
    for (const month of months) {
      const [year, number] = month.split('-').map(Number)
      const day = `${month}-${String(billDay(year, number - 1, bill.dueDay)).padStart(2, '0')}`
      if (!inWindow(day)) continue
      add('bill', `bill:${bill.id}:${day}`, translate('notifications.bill', { name: bill.name }), day, future(day))
    }
  }

  const listSince = now.getTime() - NOTIFICATION_WINDOW_DAYS * 24 * 60 * 60 * 1000
  for (const item of sources.list ?? []) {
    if (!item.addedAt || item.addedByMe !== false || !item.addedByEmail) continue
    const at = Date.parse(item.addedAt)
    if (Number.isNaN(at) || at < listSince) continue
    const addedDay = todayKey(new Date(at))
    add('list', `list:${item.id}:${item.addedAt}`,
      translate('notifications.list', { email: item.addedByEmail, name: item.name }), addedDay,
      { when: whenLabel(addedDay, today, true), addedAt: at })
  }

  const withPantryNotice = new Set<string>()
  for (const item of sources.pantry ?? []) {
    if (item.status !== 'running_low' && item.status !== 'out_of_stock') continue
    withPantryNotice.add(item.productId)
    add('pantry', `pantry:${item.productId}:${item.status}:${item.lastPurchaseDate}`,
      translate(item.status === 'out_of_stock' ? 'notifications.pantry_out' : 'notifications.pantry_low',
        { name: item.name }), today)
  }

  for (const suggestion of sources.suggestions ?? []) {
    if (suggestion.reason === 'recurring' || withPantryNotice.has(suggestion.productId)) continue
    add('suggestion', `suggestion:${suggestion.productId}`,
      translate('notifications.suggestion', { name: suggestion.name }), today)
  }

  const distance = (notice: AppNotification) => Math.abs(daysBetween(today, notice.day))
  return result.sort((a, b) => distance(a) - distance(b) || notificationTypes.indexOf(a.type) - notificationTypes.indexOf(b.type)
    || (a.type === 'list' ? (b.addedAt ?? 0) - (a.addedAt ?? 0) : 0) || a.title.localeCompare(b.title))
}

export type NotificationData = { sources: NotificationSources; readKeys: string[]; now: Date }
export type NotificationDataResult = { ok: true; data: NotificationData } | { ok: false }
export type NotificationsResult = { ok: true; notifications: AppNotification[] } | { ok: false }

/**
 * Lê as fontes em paralelo, cada uma isolada: uma que falha contribui com zero avisos.
 * Só é erro se todas as fontes da família falham (ou se as leituras da pessoa falham).
 * Sem família, só as leituras contam. Calendário não conectado ou a reconectar vale como zero avisos.
 */
export async function loadNotificationData(hasFamily: boolean, now: Date = new Date()): Promise<NotificationDataResult> {
  const today = todayKey(now)
  const to = addDays(today, NOTIFICATION_WINDOW_DAYS + 1)
  // Sem as leituras da pessoa não há como saber o que é lido: é erro, e as demais fontes nem são consultadas.
  const read = await fetchNotificationReads()
  if (!read.ok) return { ok: false }
  if (!hasFamily) return { ok: true, data: { sources: {}, readKeys: read.keys, now } }
  const [events, specialDates, bills, list, pantry, suggestions] = await Promise.all([
    listCalendarEvents(today, to), listSpecialDates(today, to), listBillReminders(), listShoppingList(),
    listPantry(), fetchSuggestions(),
  ])
  const answered = [
    events.ok || Boolean(events.notConnected) || Boolean(events.reconnectRequired),
    specialDates.ok, bills.ok, list.ok, pantry.ok, suggestions.ok,
  ]
  if (!answered.some(Boolean)) return { ok: false }
  const sources: NotificationSources = {
    events: events.ok ? events.events : undefined,
    specialDates: specialDates.ok ? specialDates.dates : undefined,
    bills: bills.ok ? bills.bills : undefined,
    list: list.ok ? list.items : undefined,
    pantry: pantry.ok ? pantry.items : undefined,
    suggestions: suggestions.ok ? suggestions.suggestions : undefined,
  }
  return { ok: true, data: { sources, readKeys: read.keys, now } }
}

/** Lê e monta os avisos já no idioma atual. */
export async function loadNotifications(hasFamily: boolean, now: Date = new Date()): Promise<NotificationsResult> {
  const result = await loadNotificationData(hasFamily, now)
  if (!result.ok) return { ok: false }
  const { sources, readKeys } = result.data
  return { ok: true, notifications: buildNotifications(sources, new Set(readKeys), now) }
}
