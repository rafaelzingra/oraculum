import { eventEmoji, type AgendaItemData } from './eventEmoji'

/** Linha de agenda: emoji do item ou do tipo (decorativo), título e quando acontece. */
export function AgendaItem({ item, whenLabel }: { item: AgendaItemData; whenLabel?: string }) {
  const when = [whenLabel, item.timeLabel].filter(Boolean).join(', ')
  return (
    <li className="agenda-item">
      <span className="agenda-emoji" aria-hidden="true">{eventEmoji(item.kind, item.emoji)}</span>
      <span className="agenda-title">{item.title}</span>
      <span className="agenda-when">{when}</span>
    </li>
  )
}
