import { useEffect, useRef, useState } from 'react'
import { deleteCalendarEvent, setCalendarEventDone } from '../services/calendar'
import { canEditEvent, timeLabel } from '../services/calendarDates'
import type { CalendarEvent } from '../types/calendar'
import { Button, Message } from './Visual'
import { IconButton } from './IconButton'
import { eventEmoji } from './eventEmoji'
import { useI18n } from '../i18n/I18nContext'
import { usePointerFine } from '../hooks/usePointerFine'

type Props = {
  event: CalendarEvent
  confirming: boolean
  onAskConfirm: (id: string | null) => void
  onDeleted: (id: string) => void
  onReconnect: () => void
  /** O servidor devolveu o evento com outro "feito". */
  onChanged: (event: CalendarEvent) => void
  onEdit: (event: CalendarEvent) => void
  /** O evento já não existe no Google. */
  onGone: (id: string) => void
  /** Compromisso de um aviso do sino (Feature 060): vem aberto e à vista. */
  focused?: boolean
}

const SWIPE_PX = 56

/** Compromisso do dia: caixinha de feito, horário e nome; tocar abre descrição e ações (lápis e lixeira). */
export function CalendarEventItem({ event, confirming, onAskConfirm, onDeleted, onReconnect, onChanged, onEdit, onGone, focused = false }: Props) {
  const { t } = useI18n()
  const pointerFine = usePointerFine()
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [expanded, setExpanded] = useState(focused)
  const row = useRef<HTMLLIElement>(null)
  const [pending, setPending] = useState<boolean | null>(null)
  const swipe = useRef<{ x: number; swiped: boolean } | null>(null)
  const done = pending ?? event.done
  const open = expanded || confirming
  const detailsId = `event-details-${event.id}`
  const actionsId = `event-actions-${event.id}`

  useEffect(() => {
    if (!focused) return
    setExpanded(true)
    row.current?.scrollIntoView({ block: 'start' })
  }, [focused])

  async function toggleDone() {
    if (pending !== null) return
    const next = !event.done
    setPending(next)
    setNotice(null)
    const result = await setCalendarEventDone(event.id, next)
    setPending(null)
    if (result.ok) onChanged(result.event)
    else if (result.reconnectRequired) onReconnect()
    else if (result.notFound) onGone(event.id)
    else setNotice(result.message)
  }

  async function remove() {
    if (busy) return
    setBusy(true)
    setNotice(null)
    const result = await deleteCalendarEvent(event.id)
    setBusy(false)
    if (result.ok) onDeleted(event.id)
    else if (result.reconnectRequired) onReconnect()
    else {
      onAskConfirm(null)
      setNotice(result.message)
    }
  }

  // Arrasto horizontal só com toque: revela as mesmas ações (Grill Q9). Mouse e teclado usam o clique.
  function onPointerDown(pointer: React.PointerEvent) {
    swipe.current = pointer.pointerType === 'touch' ? { x: pointer.clientX, swiped: false } : null
  }

  function onPointerUp(pointer: React.PointerEvent) {
    const start = swipe.current
    if (!start || pointer.pointerType !== 'touch') return
    if (Math.abs(pointer.clientX - start.x) >= SWIPE_PX) {
      start.swiped = true
      setExpanded(true)
    }
  }

  function onSummaryClick() {
    if (swipe.current?.swiped) {
      swipe.current = null
      return
    }
    setExpanded((current) => !current)
  }

  const actions = (
    <div className="calendar-event-actions" id={actionsId}>
      {canEditEvent(event) ? (
        <IconButton icon="edit" label={t('calendar.edit', { title: event.title })} onClick={() => onEdit(event)} />
      ) : (
        <span className="calendar-event-note">{t('calendar.multi_day_note')}</span>
      )}
      <IconButton icon="trash" variant="danger" label={t('event.delete_aria', { title: event.title })}
        onClick={() => { setNotice(null); onAskConfirm(event.id) }} />
    </div>
  )
  const showActions = !confirming && (pointerFine || expanded)

  return (
    <li ref={row} className={`calendar-event calendar-event-item${done ? ' calendar-event-item--done' : ''}`}>
      <div className="calendar-event-row" onPointerDown={onPointerDown} onPointerUp={onPointerUp}>
        <label className="calendar-event-check">
          <input type="checkbox" checked={done} disabled={pending !== null}
            aria-label={t('calendar.mark_done', { title: event.title })} onChange={() => void toggleDone()} />
        </label>
        <button type="button" className="calendar-event-summary" aria-expanded={open}
          aria-controls={showActions ? actionsId : event.description && open ? detailsId : undefined}
          aria-label={`${event.title}, ${timeLabel(event)}`} onClick={onSummaryClick}>
          <span className="calendar-event-time">{timeLabel(event)}</span>
          <strong className="calendar-event-title"><span className="calendar-event-emoji" aria-hidden="true">{eventEmoji('event', event.emoji)}</span> {event.title}</strong>
        </button>
        {showActions && actions}
        {confirming && (
          <div className="calendar-event-confirm">
            <Button type="button" variant="danger" disabled={busy} aria-label={t('event.confirm_delete', { title: event.title })}
              onClick={() => void remove()}>{t('event.delete')}</Button>
            <Button type="button" variant="secondary" disabled={busy} onClick={() => onAskConfirm(null)}>{t('event.keep')}</Button>
          </div>
        )}
      </div>
      {notice && <Message tone="error">{notice}</Message>}
      {open && event.description && (
        <div className="calendar-event-details" id={detailsId}>
          <p className="calendar-event-description">{event.description}</p>
        </div>
      )}
    </li>
  )
}
