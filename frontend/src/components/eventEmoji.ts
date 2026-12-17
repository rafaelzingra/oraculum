/** Tipo de item da agenda: vem da fonte do dado, não do item (Feature 053). */
export type AgendaKind = 'event' | 'bill' | 'birthday' | 'holiday'

export type AgendaItemData = {
  kind: AgendaKind
  id: string
  title: string
  /** YYYY-MM-DD */
  day: string
  timeLabel?: string
}

const emojis: Record<AgendaKind, string> = { event: '📌', bill: '💡', birthday: '🎂', holiday: '🎄' }

export function eventEmoji(kind: AgendaKind): string {
  return emojis[kind]
}
