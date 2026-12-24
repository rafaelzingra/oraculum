/** Tipo de item da agenda: vem da fonte do dado, não do item (Feature 053). */
export type AgendaKind = 'event' | 'bill' | 'birthday' | 'holiday'

export type AgendaItemData = {
  kind: AgendaKind
  id: string
  /** Id do compromisso ou da conta, chave do feriado ou id do membro: identifica o item na janela do dia (066). */
  ref?: string
  title: string
  /** YYYY-MM-DD */
  day: string
  timeLabel?: string
  /** Emoji do dado (compromisso ou feriado); vazio ou ausente usa o padrão do tipo. */
  emoji?: string
}

const emojis: Record<AgendaKind, string> = { event: '📌', bill: '💡', birthday: '🎂', holiday: '🎉' }

/** O emoji do dado quando existe, senão o padrão do tipo (feriado sem emoji = 🎉; 🎄 só vem do backend, no Natal). */
export function eventEmoji(kind: AgendaKind, emoji?: string): string {
  return emoji || emojis[kind]
}
