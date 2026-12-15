import { useEffect, useMemo, useRef, useState } from 'react'
import { listBillReminders } from '../services/billReminders'
import { listCalendarEvents, listSpecialDates } from '../services/calendar'
import {
  addDays, billsByDay, dayKey, dayLabel, eventDays, groupByDay, gridStart, monthKey, monthNames, specialByDay,
} from '../services/calendarDates'
import type { BillReminder, CalendarEvent, SpecialDate } from '../types/calendar'
import { BillReminderForm } from './BillReminderForm'
import { BillReminderList } from './BillReminderList'
import { CalendarEventForm } from './CalendarEventForm'
import { CalendarEventItem } from './CalendarEventItem'
import { Button, EmptyState, Message } from './Visual'

const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const GRID_DAYS = 42

type Props = { onReconnect: () => void }
type FormState = { kind: 'event' } | { kind: 'bill'; bill?: BillReminder } | null

const sortBills = (bills: BillReminder[]) =>
  [...bills].sort((a, b) => a.dueDay - b.dueDay || a.name.localeCompare(b.name))

/** Mês e dia do calendário da família. Os eventos vêm do Google a cada mês exibido e não são guardados no app. */
export function FamilyCalendar({ onReconnect }: Props) {
  const today = dayKey(new Date())
  const [view, setView] = useState(() => ({ year: Number(today.slice(0, 4)), month: Number(today.slice(5, 7)) - 1 }))
  const [selected, setSelected] = useState(today)
  const [byMonth, setByMonth] = useState<Record<string, CalendarEvent[]>>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [form, setForm] = useState<FormState>(null)
  const [confirmingId, setConfirmingId] = useState<string | null>(null)
  const [bills, setBills] = useState<BillReminder[] | null>(null)
  const [billsError, setBillsError] = useState<string | null>(null)
  const [billsAttempt, setBillsAttempt] = useState(0)
  const inflight = useRef(new Set<string>())
  const [specialByMonth, setSpecialByMonth] = useState<Record<string, SpecialDate[]>>({})
  const [specialErrors, setSpecialErrors] = useState<Record<string, string>>({})
  const specialInflight = useRef(new Set<string>())
  // Eventos apagados nesta tela: uma leitura que já estava em voo ao apagar não pode trazê-los de volta.
  const deleted = useRef(new Set<string>())
  const keep = (list: CalendarEvent[]) => list.filter((item) => !deleted.current.has(item.id))

  const from = gridStart(view.year, view.month)
  const events = byMonth[from]
  const error = errors[from]
  const loading = !events && !error

  useEffect(() => {
    if (byMonth[from] || errors[from] || inflight.current.has(from)) return
    inflight.current.add(from)
    void listCalendarEvents(from, addDays(from, GRID_DAYS)).then((result) => {
      inflight.current.delete(from)
      if (result.ok) setByMonth((current) => ({ ...current, [from]: keep(result.events) }))
      else if (result.reconnectRequired) onReconnect()
      else setErrors((current) => ({ ...current, [from]: 'Could not load events. Try again.' }))
    })
  }, [from, byMonth, errors, onReconnect])

  // Aniversários e feriados: uma leitura por mês exibido, em paralelo com os eventos e sem depender deles.
  useEffect(() => {
    if (specialByMonth[from] || specialErrors[from] || specialInflight.current.has(from)) return
    specialInflight.current.add(from)
    void listSpecialDates(from, addDays(from, GRID_DAYS)).then((result) => {
      specialInflight.current.delete(from)
      if (result.ok) setSpecialByMonth((current) => ({ ...current, [from]: result.dates }))
      else setSpecialErrors((current) => ({ ...current, [from]: result.message }))
    })
  }, [from, specialByMonth, specialErrors])

  // A lista de contas é lida uma vez ao abrir a tela (e de novo só em "Try again"); trocar de mês não a relê.
  useEffect(() => {
    let active = true
    void listBillReminders().then((result) => {
      if (!active) return
      if (result.ok) {
        setBills(result.bills)
        setBillsError(null)
      } else setBillsError(result.message)
    })
    return () => { active = false }
  }, [billsAttempt])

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
        if (result.ok) setByMonth({ [month]: keep(result.events) })
        else if (result.reconnectRequired) onReconnect()
      })
    }
    document.addEventListener('visibilitychange', refresh)
    return () => document.removeEventListener('visibilitychange', refresh)
  }, [onReconnect])

  const byDay = useMemo(() => groupByDay(events ?? []), [events])
  const specialDays = useMemo(() => specialByDay(specialByMonth[from] ?? []), [specialByMonth, from])
  const specialError = specialErrors[from]
  const days = useMemo(() => Array.from({ length: GRID_DAYS }, (_, index) => addDays(from, index)), [from])
  const billDays = useMemo(() => billsByDay(days, bills ?? []), [days, bills])
  const dayEvents = byDay.get(selected) ?? []
  const dayBills = billDays.get(selected) ?? []
  const daySpecial = specialDays.get(selected) ?? []
  const dayBirthdays = daySpecial.filter((item) => item.kind === 'BIRTHDAY')
  const dayHolidays = daySpecial.filter((item) => item.kind === 'HOLIDAY')

  function billSaved(bill: BillReminder) {
    setBills((current) => sortBills([...(current ?? []).filter((item) => item.id !== bill.id), bill]))
    setForm(null)
  }

  function billGone(id: string) {
    setBills((current) => (current ? current.filter((item) => item.id !== id) : current))
  }

  function retryBills() {
    setBillsError(null)
    setBillsAttempt((current) => current + 1)
  }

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
    setForm(null)
  }

  function eventGone(id: string) {
    deleted.current.add(id)
    setByMonth((current) => Object.fromEntries(Object.entries(current)
      .map(([key, list]) => [key, list.filter((item) => item.id !== id)])))
  }

  function retrySpecial() {
    setSpecialErrors((current) => Object.fromEntries(Object.entries(current).filter(([key]) => key !== from)))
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
            const billCount = billDays.get(day)?.length ?? 0
            const special = specialDays.get(day) ?? []
            const birthdayCount = special.filter((item) => item.kind === 'BIRTHDAY').length
            const holidayCount = special.length - birthdayCount
            const outside = Number(day.slice(5, 7)) - 1 !== view.month
            const classes = ['calendar-day']
            if (outside) classes.push('calendar-day--outside')
            if (day === today) classes.push('calendar-day--today')
            return (
              <button key={day} type="button" className={classes.join(' ')} aria-pressed={day === selected}
                aria-label={`${dayLabel(day)}${count ? `, ${count} ${count === 1 ? 'event' : 'events'}` : ''}${billCount ? `, ${billCount} ${billCount === 1 ? 'bill' : 'bills'}` : ''}${birthdayCount ? `, ${birthdayCount} ${birthdayCount === 1 ? 'birthday' : 'birthdays'}` : ''}${holidayCount ? `, ${holidayCount} ${holidayCount === 1 ? 'holiday' : 'holidays'}` : ''}`}
                onClick={() => setSelected(day)}>
                <span>{Number(day.slice(8))}</span>
                {(count > 0 || billCount > 0 || special.length > 0) && (
                  <span className="calendar-marks" aria-hidden="true">
                    {count > 0 && <span className="calendar-dot" />}
                    {billCount > 0 && <span className="calendar-bill-mark" />}
                    {birthdayCount > 0 && <span className="calendar-birthday-mark" />}
                    {holidayCount > 0 && <span className="calendar-holiday-mark" />}
                  </span>
                )}
              </button>
            )
          })}
        </div>
        {specialError && (
          <div className="calendar-error">
            <Message tone="error">{specialError}</Message>
            <Button type="button" variant="secondary" onClick={retrySpecial}>Try again</Button>
          </div>
        )}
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
          <div className="calendar-day-actions">
            <Button type="button" onClick={() => setForm({ kind: 'event' })} disabled={form !== null}>+ Event</Button>
            <Button type="button" variant="secondary" onClick={() => setForm({ kind: 'bill' })}
              disabled={form !== null}>+ Bill</Button>
          </div>
        </div>
        {!loading && !error && dayEvents.length === 0 && dayBills.length === 0 && daySpecial.length === 0 && (
          <EmptyState>No events on this day.</EmptyState>
        )}
        {(dayEvents.length > 0 || dayBills.length > 0 || daySpecial.length > 0) && (
          <ul className="calendar-events">
            {dayBirthdays.map((item, index) => (
              <li key={`birthday-${index}-${item.title}`} className="calendar-event calendar-birthday">
                <strong>{item.title}</strong>
                <span>All day</span>
              </li>
            ))}
            {dayHolidays.map((item, index) => (
              <li key={`holiday-${index}-${item.title}`} className="calendar-event calendar-holiday">
                <strong>{item.title}</strong>
                <span>All day</span>
              </li>
            ))}
            {dayBills.map((bill) => (
              <li key={`bill-${bill.id}`} className="calendar-event calendar-bill">
                <strong>{bill.name}</strong>
                <span>Bill</span>
              </li>
            ))}
            {dayEvents.map((event) => (
              <CalendarEventItem key={event.id} event={event} confirming={confirmingId === event.id}
                onAskConfirm={setConfirmingId} onDeleted={eventGone} onReconnect={onReconnect} />
            ))}
          </ul>
        )}
      </section>
      {form?.kind === 'event' && (
        <CalendarEventForm key={selected} initialDate={selected} onSaved={saved} onCancel={() => setForm(null)}
          onReconnect={onReconnect} />
      )}
      {form?.kind === 'bill' && (
        <BillReminderForm key={form.bill?.id ?? selected} bill={form.bill} initialDay={Number(selected.slice(8))}
          onSaved={billSaved} onCancel={() => setForm(null)} onMissing={billGone} />
      )}
      <BillReminderList bills={bills} error={billsError} onRetry={retryBills}
        onEdit={(bill) => setForm({ kind: 'bill', bill })} onDeleted={billGone} />
    </div>
  )
}
