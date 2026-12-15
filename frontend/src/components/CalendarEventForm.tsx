import { useState, type FormEvent } from 'react'
import { createCalendarEvent } from '../services/calendar'
import type { CalendarEvent } from '../types/calendar'
import { useI18n } from '../i18n/I18nContext'
import { useLanguageChange } from '../i18n/useLanguageChange'
import { BinaryControl, Button, Field, Message } from './Visual'

type Props = {
  initialDate: string
  onSaved: (event: CalendarEvent) => void
  onCancel: () => void
  onReconnect: () => void
}

/** Formulário "+ Event". Falhas mantêm o formulário aberto com os dados digitados. */
export function CalendarEventForm({ initialDate, onSaved, onCancel, onReconnect }: Props) {
  const { t } = useI18n()
  const [title, setTitle] = useState('')
  const [date, setDate] = useState(initialDate)
  const [allDay, setAllDay] = useState(false)
  const [startTime, setStartTime] = useState('')
  const [endTime, setEndTime] = useState('')
  const [description, setDescription] = useState('')
  const [error, setError] = useState<string | null>(null)
  // Erro já traduzido em estado: some na troca de idioma (044); o formulário fica.
  useLanguageChange(() => setError(null))
  const [saving, setSaving] = useState(false)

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

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (saving) return
    const problem = validate()
    setError(problem)
    if (problem) return
    setSaving(true)
    const result = await createCalendarEvent({
      title: title.trim(),
      date,
      allDay,
      ...(allDay ? {} : { startTime, endTime }),
      ...(description.trim() ? { description: description.trim() } : {}),
    })
    setSaving(false)
    if (result.ok) onSaved(result.event)
    else if (result.reconnectRequired) onReconnect()
    else setError(result.message)
  }

  return (
    <form className="panel calendar-form" onSubmit={(event) => void submit(event)} noValidate aria-label={t('event.new')}>
      <h2>{t('event.new')}</h2>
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
      {error && <Message tone="error">{error}</Message>}
      <div className="calendar-form-actions">
        <Button type="submit" disabled={saving}>{saving ? t('event.saving') : t('event.save')}</Button>
        <Button type="button" variant="secondary" disabled={saving} onClick={onCancel}>{t('event.cancel')}</Button>
      </div>
    </form>
  )
}
