import { useEffect, useMemo, useRef, useState } from 'react'
import { listCalendarEvents } from '../services/calendar'
import {
  addDays, dayKey, dayLabel, eventDays, groupByDay, gridStart, monthKey, monthNames, timeLabel,
} from '../services/calendarDates'
import type { CalendarEvent } from '../types/calendar'
import { CalendarEventForm } from './CalendarEventForm'
import { Button, EmptyState, Message } from './Visual'

const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const GRID_DAYS = 42

type Props = { onReconnect: () => void }

/** Mês e dia do calendário da família. Os eventos vêm do Google a cada mês exibido e não são guardados no app. */
export function FamilyCalendar({ onReconnect }: Props) {
  const today = dayKey(new Date())
  const [view, setView] = useState(() => ({ year: Number(today.slice(0, 4)), month: Number(today.slice(5, 7)) - 1 }))
  const [selected, setSelected] = useState(today)
  const [byMonth, setByMonth] = useState<Record<string, CalendarEvent[]>>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formOpen, setFormOpen] = useState(false)
  const inflight = useRef(new Set<string>())

  const from = gridStart(view.year, view.month)
  const events = byMonth[from]
  const error = errors[from]
  const loading = !events && !error

  useEffect(() => {
    if (byMonth[from] || errors[from] || inflight.current.has(from)) return
    inflight.current.add(from)
    void listCalendarEvents(from, addDays(from, GRID_DAYS)).then((result) => {
      inflight.current.delete(from)
      if (result.ok) setByMonth((current) => ({ ...current, [from]: result.events }))
      else if (result.reconnectRequired) onReconnect()
      else setErrors((current) => ({ ...current, [from]: 'Could not load events. Try again.' }))
    })
  }, [from, byMonth, errors, onReconnect])

  // Eventos criados ou movidos direto no Google aparecem ao voltar para o app: relê o mês exibido e descarta os
  // outros meses guardados, sem esvaziar a tela enquanto a nova leitura não chega.
  const shown = useRef(from)
  shown.current = from
  useEffect(() => {
    function refresh() {
      if (document.visibilityState !== 'visible') return
      const month = shown.current
      if (inflight.current.has(month)) return
      inflight.current.add(month)
      void listCalendarEvents(month, addDays(month, GRID_DAYS)).then((result) => {
        inflight.current.delete(month)
        if (result.ok) setByMonth({ [month]: result.events })
        else if (result.reconnectRequired) onReconnect()
      })
    }
    document.addEventListener('visibilitychange', refresh)
    return () => document.removeEventListener('visibilitychange', refresh)
  }, [onReconnect])

  const byDay = useMemo(() => groupByDay(events ?? []), [events])
  const days = Array.from({ length: GRID_DAYS }, (_, index) => addDays(from, index))
  const dayEvents = byDay.get(selected) ?? []

  function showMonth(year: number, month: number, day?: string) {
    const normalized = new Date(Date.UTC(year, month, 1))
    const nextYear = normalized.getUTCFullYear()
    const nextMonth = normalized.getUTCMonth()
    setView({ year: nextYear, month: nextMonth })
    const todayInMonth = today.startsWith(monthKey(nextYear, nextMonth).slice(0, 7))
    setSelected(day ?? (todayInMonth ? today : monthKey(nextYear, nextMonth)))
  }

  function saved(event: CalendarEvent) {
    const created = eventDays(event)
    setByMonth((current) => Object.fromEntries(Object.entries(current).map(([key, list]) => {
      const end = addDays(key, GRID_DAYS)
      return [key, created.some((day) => day >= key && day < end) ? [...list, event] : list]
    })))
    setSelected(created[0])
    const [year, month] = created[0].split('-').map(Number)
    setView({ year, month: month - 1 })
    setFormOpen(false)
  }

  function retry() {
    setErrors((current) => Object.fromEntries(Object.entries(current).filter(([key]) => key !== from)))
  }

  return (
    <div className="calendar-layout">
      <section className="panel calendar-month" aria-label="Month">
        <div className="calendar-toolbar">
          <Button type="button" variant="secondary" aria-label="Previous month"
            onClick={() => showMonth(view.year, view.month - 1)}>&lt;</Button>
          <h2 aria-live="polite">{monthNames[view.month]} {view.year}</h2>
          <Button type="button" variant="secondary" aria-label="Next month"
            onClick={() => showMonth(view.year, view.month + 1)}>&gt;</Button>
          <Button type="button" variant="secondary" className="calendar-today"
            onClick={() => showMonth(Number(today.slice(0, 4)), Number(today.slice(5, 7)) - 1, today)}>Today</Button>
        </div>
        <div className="calendar-grid" role="group" aria-label={`${monthNames[view.month]} ${view.year}`}>
          {weekdays.map((name) => <span key={name} className="calendar-weekday">{name}</span>)}
          {days.map((day) => {
            const count = byDay.get(day)?.length ?? 0
            const outside = Number(day.slice(5, 7)) - 1 !== view.month
            const classes = ['calendar-day']
            if (outside) classes.push('calendar-day--outside')
            if (day === today) classes.push('calendar-day--today')
            return (
              <button key={day} type="button" className={classes.join(' ')} aria-pressed={day === selected}
                aria-label={`${dayLabel(day)}${count ? `, ${count} ${count === 1 ? 'event' : 'events'}` : ''}`}
                onClick={() => setSelected(day)}>
                <span>{Number(day.slice(8))}</span>
                {count > 0 && <span className="calendar-dot" aria-hidden="true" />}
              </button>
            )
          })}
        </div>
        {loading && <Message>Loading events...</Message>}
        {error && (
          <div className="calendar-error">
            <Message tone="error">{error}</Message>
            <Button type="button" variant="secondary" onClick={retry}>Try again</Button>
          </div>
        )}
      </section>
      <section className="panel calendar-day-panel" aria-label="Day">
        <div className="calendar-day-heading">
          <h2>{dayLabel(selected)}</h2>
          <Button type="button" onClick={() => setFormOpen(true)} disabled={formOpen}>+ Event</Button>
        </div>
        {!loading && !error && dayEvents.length === 0 && <EmptyState>No events on this day.</EmptyState>}
        {dayEvents.length > 0 && (
          <ul className="calendar-events">
            {dayEvents.map((event) => (
              <li key={event.id} className="calendar-event">
                <strong>{event.title}</strong>
                <span>{timeLabel(event)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
      {formOpen && (
        <CalendarEventForm key={selected} initialDate={selected} onSaved={saved} onCancel={() => setFormOpen(false)}
          onReconnect={onReconnect} />
      )}
    </div>
  )
}
