import { translate } from '../i18n/translate'
import type { BillReminder, CalendarEvent, SpecialDate } from '../types/calendar'
import type { PantryItem } from '../types/pantry'
import type { ShoppingListItem, ShoppingSuggestion } from '../types/shoppingList'
import { listBillReminders } from './billReminders'
import { listCalendarEvents, listSpecialDates } from './calendar'
import { addDays, billDay, eventDays } from './calendarDates'
import { dayLabelFor, todayKey } from './dashboard'
import { fetchNotificationReads } from './notificationReads'
import { listPantry } from './pantry'
import { fetchSuggestions, listShoppingList } from './shoppingList'

/** Janela de avisos: de hoje a hoje + 7 dias, em America/Sao_Paulo (Feature 047). */
export const NOTIFICATION_WINDOW_DAYS = 7
export const MAX_KEY_LENGTH = 200

/** Tipos na ordem de desempate da lista. */
export const notificationTypes = ['event', 'special', 'bill', 'list', 'pantry', 'suggestion'] as const
export type NotificationType = typeof notificationTypes[number]
export type NotificationTarget = '#calendar' | '#shopping-list' | '#pantry'

export type AppNotification = {
  key: string
  type: NotificationType
  title: string
  /** Epoch em ms que ordena a lista (mais recente primeiro). */
  at: number
  /** Data relativa de `at`: hoje, ontem ou há N dias. */
  ago: string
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

/** Início da janela do dia do fato: o dia menos 7 dias, no máximo hoje. */
function windowStart(day: string, today: string): number {
  const start = addDays(day, -NOTIFICATION_WINDOW_DAYS)
  return startOfDay(start < today ? start : today)
}

/** Data relativa de `at` em relação a hoje (America/Sao_Paulo): hoje, ontem ou há N dias. */
function agoLabel(at: number, today: string): string {
  const days = Math.max(0, Math.round((startOfDay(today) - startOfDay(todayKey(new Date(at)))) / (24 * 60 * 60 * 1000)))
  if (days === 0) return translate('notifications.ago_today')
  if (days === 1) return translate('notifications.ago_yesterday')
  return translate('notifications.ago_days', { count: days })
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
  const add = (type: NotificationType, key: string, title: string, at: number) => {
    const bounded = key.slice(0, MAX_KEY_LENGTH)
    result.push({ key: bounded, type, title, at, ago: agoLabel(at, today), target: targets[type], read: readKeys.has(bounded) })
  }

  for (const event of sources.events ?? []) {
    const days = eventDays(event)
    const day = days.find(inWindow)
    if (day === undefined) continue
    add('event', `event:${event.id}:${days[0]}`,
      translate('notifications.event', { title: event.title, day: dayLabelFor(day, today) }), windowStart(day, today))
  }

  for (const item of sources.specialDates ?? []) {
    if (!inWindow(item.date)) continue
    add('special', `special:${item.date}:${item.kind}:${item.title}`,
      translate('notifications.special', { title: item.title, day: dayLabelFor(item.date, today) }),
      windowStart(item.date, today))
  }

  const months = new Set([today.slice(0, 7), last.slice(0, 7)])
  for (const bill of sources.bills ?? []) {
    for (const month of months) {
      const [year, number] = month.split('-').map(Number)
      const day = `${month}-${String(billDay(year, number - 1, bill.dueDay)).padStart(2, '0')}`
      if (!inWindow(day)) continue
      add('bill', `bill:${bill.id}:${day}`,
        translate('notifications.bill', { name: bill.name, day: dayLabelFor(day, today) }), windowStart(day, today))
    }
  }

  const listSince = now.getTime() - NOTIFICATION_WINDOW_DAYS * 24 * 60 * 60 * 1000
  for (const item of sources.list ?? []) {
    if (!item.addedAt || item.addedByMe !== false || !item.addedByEmail) continue
    const at = Date.parse(item.addedAt)
    if (Number.isNaN(at) || at < listSince) continue
    add('list', `list:${item.id}:${item.addedAt}`,
      translate('notifications.list', { email: item.addedByEmail, name: item.name }), at)
  }

  const midnight = startOfDay(today)
  const withPantryNotice = new Set<string>()
  for (const item of sources.pantry ?? []) {
    if (item.status !== 'running_low' && item.status !== 'out_of_stock') continue
    withPantryNotice.add(item.productId)
    add('pantry', `pantry:${item.productId}:${item.status}:${item.lastPurchaseDate}`,
      translate(item.status === 'out_of_stock' ? 'notifications.pantry_out' : 'notifications.pantry_low',
        { name: item.name }), midnight)
  }

  for (const suggestion of sources.suggestions ?? []) {
    if (withPantryNotice.has(suggestion.productId)) continue
    add('suggestion', `suggestion:${suggestion.productId}`,
      translate('notifications.suggestion', { name: suggestion.name }), midnight)
  }

  return result.sort((a, b) => b.at - a.at || notificationTypes.indexOf(a.type) - notificationTypes.indexOf(b.type)
    || a.title.localeCompare(b.title))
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
