import { useState, type FormEvent } from 'react'
import { createCalendarEvent } from '../services/calendar'
import type { CalendarEvent } from '../types/calendar'
import { BinaryControl, Button, Field, Message } from './Visual'

type Props = {
  initialDate: string
  onSaved: (event: CalendarEvent) => void
  onCancel: () => void
  onReconnect: () => void
}

/** Formulário "+ Event". Falhas mantêm o formulário aberto com os dados digitados. */
export function CalendarEventForm({ initialDate, onSaved, onCancel, onReconnect }: Props) {
  const [title, setTitle] = useState('')
  const [date, setDate] = useState(initialDate)
  const [allDay, setAllDay] = useState(false)
  const [startTime, setStartTime] = useState('')
  const [endTime, setEndTime] = useState('')
  const [description, setDescription] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  function validate(): string | null {
    if (!title.trim()) return 'Enter a title.'
    if (title.trim().length > 200) return 'The title can have up to 200 characters.'
    if (!date) return 'Choose a date.'
    if (description.length > 2000) return 'The description can have up to 2000 characters.'
    if (!allDay) {
      if (!startTime || !endTime) return 'Enter the start and end times.'
      if (endTime <= startTime) return 'The end must be after the start.'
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
    <form className="panel calendar-form" onSubmit={(event) => void submit(event)} noValidate aria-label="New event">
      <h2>New event</h2>
      <Field label="Title" value={title} maxLength={200} onChange={(event) => setTitle(event.target.value)} />
      <Field label="Date" type="date" value={date} onChange={(event) => setDate(event.target.value)} />
      <BinaryControl label="All day" checked={allDay} onChange={(event) => setAllDay(event.target.checked)} />
      {!allDay && (
        <div className="calendar-form-times">
          <Field label="Start" type="time" value={startTime} onChange={(event) => setStartTime(event.target.value)} />
          <Field label="End" type="time" value={endTime} onChange={(event) => setEndTime(event.target.value)} />
        </div>
      )}
      <Field label="Description (optional)" value={description} onChange={(event) => setDescription(event.target.value)} />
      {error && <Message tone="error">{error}</Message>}
      <div className="calendar-form-actions">
        <Button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save event'}</Button>
        <Button type="button" variant="secondary" disabled={saving} onClick={onCancel}>Cancel</Button>
      </div>
    </form>
  )
}
