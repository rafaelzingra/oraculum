import { useEffect, useRef, useState } from 'react'
import type { SaveNoteResult } from '../services/calendar'
import type { SpecialDate } from '../types/calendar'
import { useI18n } from '../i18n/I18nContext'
import { usePointerFine } from '../hooks/usePointerFine'
import { Button, Message } from './Visual'
import { IconButton } from './IconButton'
import { eventEmoji } from './eventEmoji'

type Props = {
  item: SpecialDate
  /** Item de um "Vem aí" ou aviso: vem aberto e à vista. */
  focused?: boolean
  onSaveNote: (item: SpecialDate, note: string) => Promise<SaveNoteResult>
}

export const NOTE_MAX = 500

/** Feriado ou aniversário do dia: tocar abre a anotação da família; o lápis a edita (Feature 066). */
export function CalendarSpecialItem({ item, focused = false, onSaveNote }: Props) {
  const { t } = useI18n()
  const pointerFine = usePointerFine()
  const birthday = item.kind === 'BIRTHDAY'
  const [expanded, setExpanded] = useState(focused)
  const [editing, setEditing] = useState(false)
  const [text, setText] = useState(item.note)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const row = useRef<HTMLLIElement>(null)
  const detailsId = `special-note-${item.kind}-${item.ref}`

  useEffect(() => {
    if (!focused) return
    setExpanded(true)
    row.current?.scrollIntoView({ block: 'start' })
  }, [focused])

  async function save() {
    if (busy) return
    setBusy(true)
    setError(null)
    const result = await onSaveNote(item, text)
    setBusy(false)
    if (result.ok) setEditing(false)
    else setError(result.message)
  }

  function startEditing() {
    setText(item.note)
    setError(null)
    setExpanded(true)
    setEditing(true)
  }

  function cancel() {
    setEditing(false)
    setError(null)
  }

  return (
    <li ref={row} className={`calendar-event calendar-event-item ${birthday ? 'calendar-birthday' : 'calendar-holiday'}`}>
      <div className="calendar-event-row calendar-event-row--plain">
        <button type="button" className="calendar-event-summary" aria-expanded={expanded} aria-controls={detailsId}
          onClick={() => setExpanded((current) => !current)}>
          <span className="calendar-event-time">{t('calendar.all_day')}</span>
          <strong className="calendar-event-title">
            <span aria-hidden="true">{eventEmoji(birthday ? 'birthday' : 'holiday', item.emoji)}</span> {item.title}
            {item.note && <span className="calendar-note-mark" role="img" aria-label={t('calendar.note_has')}>📝</span>}
          </strong>
        </button>
        {!editing && (pointerFine || expanded) && (
          <div className="calendar-event-actions">
            <IconButton icon="edit" label={t('calendar.note_edit_aria', { title: item.title })} onClick={startEditing} />
          </div>
        )}
      </div>
      {expanded && (
        <div className="calendar-event-details" id={detailsId}>
          {editing ? (
            <div className="calendar-note-form">
              <textarea aria-label={t('calendar.note_label')} value={text} maxLength={NOTE_MAX} disabled={busy}
                onChange={(event) => setText(event.target.value)} />
              <span className="calendar-note-count">{t('calendar.note_count', { count: text.length })}</span>
              {error && <Message tone="error">{error}</Message>}
              <div className="calendar-form-actions">
                <Button type="button" disabled={busy} onClick={() => void save()}>
                  {busy ? t('calendar.note_saving') : error ? t('calendar.try_again') : t('calendar.note_save')}
                </Button>
                <Button type="button" variant="secondary" disabled={busy} onClick={cancel}>{t('calendar.note_cancel')}</Button>
              </div>
            </div>
          ) : (
            <p className={`calendar-note-text${item.note ? '' : ' calendar-note-text--empty'}`}>{item.note || t('calendar.note_none')}</p>
          )}
        </div>
      )}
    </li>
  )
}
