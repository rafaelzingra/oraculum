import type { MouseEvent } from 'react'
import { eventEmoji, type AgendaItemData } from './eventEmoji'

type AgendaItemProps = {
  item: AgendaItemData
  whenLabel?: string
  /** Com `href`, a linha inteira é um link para o dia no calendário. */
  href?: string
  onOpen?: (event: MouseEvent<HTMLAnchorElement>, href: string) => void
}

/** Linha de agenda: emoji do item ou do tipo (decorativo), título e quando acontece; opcionalmente um link. */
export function AgendaItem({ item, whenLabel, href, onOpen }: AgendaItemProps) {
  const when = [whenLabel, item.timeLabel].filter(Boolean).join(', ')
  const emoji = <span className="agenda-emoji" aria-hidden="true">{eventEmoji(item.kind, item.emoji)}</span>
  const title = <span className="agenda-title">{item.title}</span>
  const whenText = <span className="agenda-when">{when}</span>
  if (href === undefined) return <li className="agenda-item">{emoji}{title}{whenText}</li>
  const open = (event: MouseEvent<HTMLAnchorElement>) => {
    // Ctrl, Shift, Cmd e botão do meio seguem o comportamento nativo (nova aba ou janela).
    if (event.ctrlKey || event.shiftKey || event.metaKey || event.button !== 0) return
    onOpen?.(event, href)
  }
  return (
    <li className="agenda-item">
      <a className="agenda-link" href={href} onClick={open}>
        {emoji}{title}{whenText}
        <span className="agenda-chevron" aria-hidden="true">›</span>
      </a>
    </li>
  )
}
