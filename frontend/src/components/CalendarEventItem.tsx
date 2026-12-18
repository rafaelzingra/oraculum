import { useState } from 'react'
import { deleteCalendarEvent } from '../services/calendar'
import { timeLabel } from '../services/calendarDates'
import type { CalendarEvent } from '../types/calendar'
import { Button, Message } from './Visual'
import { useI18n } from '../i18n/I18nContext'

type Props = {
  event: CalendarEvent
  confirming: boolean
  onAskConfirm: (id: string | null) => void
  onDeleted: (id: string) => void
  onReconnect: () => void
}

/** Evento do dia com "Delete" e confirmação inline ("Delete" / "Keep"). */
export function CalendarEventItem({ event, confirming, onAskConfirm, onDeleted, onReconnect }: Props) {
  const { t } = useI18n()
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)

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

  return (
    <li className="calendar-event">
      <strong>{event.title}</strong>
      <span>{timeLabel(event)}</span>
      {notice && <Message tone="error">{notice}</Message>}
      {confirming ? (
        <div className="calendar-form-actions">
          <Button type="button" variant="danger" disabled={busy} aria-label={t('event.confirm_delete', { title: event.title })}
            onClick={() => void remove()}>{t('event.delete')}</Button>
          <Button type="button" variant="secondary" disabled={busy} onClick={() => onAskConfirm(null)}>{t('event.keep')}</Button>
        </div>
      ) : (
        <div className="calendar-form-actions">
          <Button type="button" variant="danger" aria-label={t('event.delete_aria', { title: event.title })}
            onClick={() => { setNotice(null); onAskConfirm(event.id) }}>{t('event.delete')}</Button>
        </div>
      )}
    </li>
  )
}
