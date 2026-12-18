import { eventEmoji, type AgendaItemData } from './eventEmoji'

/** Linha de agenda: emoji do tipo (decorativo), título e quando acontece. */
export function AgendaItem({ item, whenLabel }: { item: AgendaItemData; whenLabel: string }) {
  return (
    <li className="agenda-item">
      <span className="agenda-emoji" aria-hidden="true">{eventEmoji(item.kind)}</span>
      <span className="agenda-title">{item.title}</span>
      <span className="agenda-when">{item.timeLabel ? `${whenLabel}, ${item.timeLabel}` : whenLabel}</span>
    </li>
  )
}
