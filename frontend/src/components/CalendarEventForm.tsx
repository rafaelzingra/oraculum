import { useState, type FormEvent } from 'react'
import { createCalendarEvent, updateCalendarEvent } from '../services/calendar'
import type { CalendarEvent } from '../types/calendar'
import { useI18n } from '../i18n/I18nContext'
import { useLanguageChange } from '../i18n/useLanguageChange'
import { EventEmojiPicker } from './EventEmojiPicker'
import { BinaryControl, Button, Field, Message } from './Visual'

type Props = {
  initialDate: string
  /** Compromisso em edição; sem ele o formulário cria um. */
  event?: CalendarEvent
  onSaved: (event: CalendarEvent) => void
  onCancel: () => void
  onReconnect: () => void
  /** O compromisso editado já não existe no Google. */
  onMissing?: (id: string) => void
}

/** Formulário "+ Event" e "Edit". Falhas mantêm o formulário aberto com os dados digitados. */
export function CalendarEventForm({ initialDate, event: editing, onSaved, onCancel, onReconnect, onMissing }: Props) {
  const { t } = useI18n()
  const [title, setTitle] = useState(editing?.title ?? '')
  const [date, setDate] = useState(editing ? editing.start.slice(0, 10) : initialDate)
  const [allDay, setAllDay] = useState(editing?.allDay ?? false)
  const [startTime, setStartTime] = useState(editing && !editing.allDay ? editing.start.slice(11, 16) : '')
  const [endTime, setEndTime] = useState(editing && !editing.allDay ? editing.end.slice(11, 16) : '')
  const [description, setDescription] = useState(editing?.description ?? '')
  const [emoji, setEmoji] = useState(editing?.emoji ?? '')
  const [error, setError] = useState<string | null>(null)
  // Erro já traduzido em estado: some na troca de idioma (044); o formulário fica.
  useLanguageChange(() => setError(null))
  const [saving, setSaving] = useState(false)

  const heading = editing ? t('event.edit') : t('event.new')

  function validate(): string | null {
    if (!title.trim()) return t('event.enter_title')
    if (title.trim().length > 200) return t('event.title_long')
    if (!date) return t('event.choose_date')
    if (description.length > 2000) return t('event.description_long')
    if (!allDay) {
      if (!startTime || !endTime) return t('event.enter_times')
      if (endTime <= startTime) return t('event.end_after_start')
    }
    return null
  }

  async function submit(submitted: FormEvent) {
    submitted.preventDefault()
    if (saving) return
    const problem = validate()
    setError(problem)
    if (problem) return
    setSaving(true)
    const body = {
      title: title.trim(),
      date,
      allDay,
      ...(allDay ? {} : { startTime, endTime }),
      ...(description.trim() ? { description: description.trim() } : {}),
      ...(emoji ? { emoji } : {}),
    }
    const result = editing ? await updateCalendarEvent(editing.id, body) : await createCalendarEvent(body)
    setSaving(false)
    if (result.ok) onSaved(result.event)
    else if (result.reconnectRequired) onReconnect()
    else {
      setError(result.message)
      if (editing && 'notFound' in result && result.notFound) onMissing?.(editing.id)
    }
  }

  return (
    <form className="calendar-form" onSubmit={(submitted) => void submit(submitted)} noValidate aria-label={heading}>
      <h3>{heading}</h3>
      <Field label={t('event.title')} value={title} maxLength={200} onChange={(event) => setTitle(event.target.value)} />
      <Field label={t('event.date')} type="date" value={date} onChange={(event) => setDate(event.target.value)} />
      <BinaryControl label={t('event.all_day')} checked={allDay} onChange={(event) => setAllDay(event.target.checked)} />
      {!allDay && (
        <div className="calendar-form-times">
          <Field label={t('event.start')} type="time" value={startTime} onChange={(event) => setStartTime(event.target.value)} />
          <Field label={t('event.end')} type="time" value={endTime} onChange={(event) => setEndTime(event.target.value)} />
        </div>
      )}
      <Field label={t('event.description')} value={description} onChange={(event) => setDescription(event.target.value)} />
      <EventEmojiPicker value={emoji} onChange={setEmoji} />
      {error && <Message tone="error">{error}</Message>}
      <div className="calendar-form-actions">
        <Button type="submit" disabled={saving}>{saving ? t('event.saving') : t('event.save')}</Button>
        <Button type="button" variant="secondary" disabled={saving} onClick={onCancel}>{t('event.cancel')}</Button>
      </div>
    </form>
  )
}
