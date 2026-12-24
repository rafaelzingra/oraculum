import type { BillReminder, CalendarEvent, SpecialDate } from '../types/calendar'
import { eventEmoji, type AgendaKind } from '../components/eventEmoji'

export type DayItem = { kind: AgendaKind; emoji: string; title: string }

/** Itens do dia no mês grande, em ordem única: compromissos, depois aniversários e feriados, depois contas (Grill Q7). */
export function dayItems(events: CalendarEvent[], special: SpecialDate[], bills: BillReminder[]): DayItem[] {
  return [
    ...events.map((item): DayItem => ({ kind: 'event', emoji: eventEmoji('event', item.emoji), title: item.title })),
    ...special.filter((item) => item.kind === 'BIRTHDAY')
      .map((item): DayItem => ({ kind: 'birthday', emoji: eventEmoji('birthday'), title: item.title })),
    ...special.filter((item) => item.kind === 'HOLIDAY')
      .map((item): DayItem => ({ kind: 'holiday', emoji: eventEmoji('holiday', item.emoji), title: item.title })),
    ...bills.map((item): DayItem => ({ kind: 'bill', emoji: eventEmoji('bill'), title: item.name })),
  ]
}

/** Quantos nomes o dia do mês mostra antes do "+N". */
export const DAY_ITEMS_SHOWN = 2
