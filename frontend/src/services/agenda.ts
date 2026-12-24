import type { AgendaItemData } from '../components/eventEmoji'
import type { BillReminder, CalendarEvent, SpecialDate } from '../types/calendar'
import { billDay, eventDays } from './calendarDates'

/** Primeiro dia do evento a contar a partir de hoje: em curso desde antes de hoje vale "hoje". */
export function effectiveDay(event: CalendarEvent, today: string): string | null {
  const days = eventDays(event)
  const last = days[days.length - 1]
  if (last < today) return null
  const first = days[0]
  return first < today ? today : first
}

/** Hoje antes de amanhã; dia inteiro antes de com horário; depois por horário e título. */
export function agendaOrder(a: AgendaItemData, b: AgendaItemData): number {
  return a.day.localeCompare(b.day) || Number(a.timeLabel !== undefined) - Number(b.timeLabel !== undefined)
    || (a.timeLabel ?? '').localeCompare(b.timeLabel ?? '') || a.title.localeCompare(b.title)
}

/** Destino da linha no calendário (formato da 060): o dia e, só no compromisso, o id. */
export function calendarHash(item: AgendaItemData): string {
  return `#calendar?day=${item.day}${item.kind === 'event' ? `&event=${encodeURIComponent(item.id)}` : ''}`
}

export function eventItem(event: CalendarEvent, day: string): AgendaItemData {
  return { kind: 'event', id: event.id, ref: event.id, title: event.title, day, timeLabel: event.allDay ? undefined : event.start.slice(11, 16), emoji: event.emoji }
}

export function specialItem(date: SpecialDate): AgendaItemData {
  const kind = date.kind === 'BIRTHDAY' ? 'birthday' : 'holiday'
  return { kind, id: `${kind}-${date.date}-${date.title}`, title: date.title, day: date.date, emoji: date.emoji, ref: date.ref }
}

export function billItem(bill: BillReminder, day: string): AgendaItemData {
  return { kind: 'bill', id: `${bill.id}-${day}`, ref: bill.id, title: bill.name, day }
}

/** Próxima ocorrência do vencimento a partir de `today` (inclusive), por `billDay`: este mês ou, já passado, o seguinte. */
export function nextBillDay(bill: BillReminder, today: string): string {
  const [year, month] = today.split('-').map(Number)
  const pad = (value: number) => String(value).padStart(2, '0')
  const thisMonth = `${year}-${pad(month)}-${pad(billDay(year, month - 1, bill.dueDay))}`
  if (thisMonth >= today) return thisMonth
  const next = new Date(Date.UTC(year, month, 1))
  const nextYear = next.getUTCFullYear()
  const nextMonth = next.getUTCMonth()
  return `${nextYear}-${pad(nextMonth + 1)}-${pad(billDay(nextYear, nextMonth, bill.dueDay))}`
}

/** "Vem aí": até `limit` itens de hoje em diante, só do que já foi carregado (Grill Q12). */
export function buildUpcoming(
  events: CalendarEvent[], dates: SpecialDate[], bills: BillReminder[], today: string, limit = 5,
): AgendaItemData[] {
  const items: AgendaItemData[] = []
  for (const event of events) {
    if (event.done) continue
    const day = effectiveDay(event, today)
    if (day !== null) items.push(eventItem(event, day))
  }
  for (const date of dates) if (date.date >= today) items.push(specialItem(date))
  for (const bill of bills) items.push(billItem(bill, nextBillDay(bill, today)))
  return items.sort(agendaOrder).slice(0, limit)
}
