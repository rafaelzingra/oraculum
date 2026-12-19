import { useEffect, useMemo, useRef, useState } from 'react'
import { listBillReminders } from '../services/billReminders'
import { listCalendarEvents, listSpecialDates } from '../services/calendar'
import {
  addDays, billsByDay, dayEventEmoji, dayKey, dayLabel, eventDays, groupByDay, gridStart, monthKey, monthName, specialByDay,
} from '../services/calendarDates'
import type { BillReminder, CalendarEvent, SpecialDate } from '../types/calendar'
import { buildUpcoming } from '../services/agenda'
import { dayLabelFor } from '../services/dashboard'
import { AgendaItem } from './AgendaItem'
import { eventEmoji } from './eventEmoji'
import { CalendarDayDialog } from './CalendarDayDialog'
import { BillReminderForm } from './BillReminderForm'
import { BillReminderList } from './BillReminderList'
import { CalendarEventForm } from './CalendarEventForm'
import { CalendarEventItem } from './CalendarEventItem'
import { Button, EmptyState, Message } from './Visual'
import { useI18n } from '../i18n/I18nContext'
import { getLanguage } from '../i18n/currentLanguage'
import { translate, type TranslationKey } from '../i18n/translate'

const weekdays: TranslationKey[] = ['weekday.sun', 'weekday.mon', 'weekday.tue', 'weekday.wed', 'weekday.thu', 'weekday.fri', 'weekday.sat']
const GRID_DAYS = 42

type Props = { onReconnect: () => void }
type FormState = { kind: 'event'; event?: CalendarEvent } | { kind: 'bill'; bill?: BillReminder } | null

const sortBills = (bills: BillReminder[]) =>
  [...bills].sort((a, b) => a.dueDay - b.dueDay || a.name.localeCompare(b.name))

/** Mês e dia do calendário da família. Os eventos vêm do Google a cada mês exibido e não são guardados no app. */
export function FamilyCalendar({ onReconnect }: Props) {
  const { t, language } = useI18n()
  const today = dayKey(new Date())
  const [view, setView] = useState(() => ({ year: Number(today.slice(0, 4)), month: Number(today.slice(5, 7)) - 1 }))
  const [selected, setSelected] = useState(today)
  const [byMonth, setByMonth] = useState<Record<string, CalendarEvent[]>>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [form, setForm] = useState<FormState>(null)
  const [dayOpen, setDayOpen] = useState(false)
  const [confirmingId, setConfirmingId] = useState<string | null>(null)
  const [goneNotice, setGoneNotice] = useState(false)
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
      else setErrors((current) => ({ ...current, [from]: translate('calendar.events_failed') }))
    })
  }, [from, byMonth, errors, onReconnect])

  // Aniversários e feriados: uma leitura por mês exibido, em paralelo com os eventos e sem depender deles.
  useEffect(() => {
    if (specialByMonth[from] || specialErrors[from] || specialInflight.current.has(from)) return
    specialInflight.current.add(from)
    const requested = getLanguage()
    void listSpecialDates(from, addDays(from, GRID_DAYS)).then((result) => {
      if (requested !== getLanguage()) return
      specialInflight.current.delete(from)
      if (result.ok) setSpecialByMonth((current) => ({ ...current, [from]: result.dates }))
      else setSpecialErrors((current) => ({ ...current, [from]: result.message }))
    })
  }, [from, specialByMonth, specialErrors])

  // Troca de idioma: títulos de feriados e aniversários vêm do backend; descarta o cache e relê os meses visíveis (Q5).
  const lastLanguage = useRef(language)
  useEffect(() => {
    if (lastLanguage.current === language) return
    lastLanguage.current = language
    specialInflight.current.clear()
    setSpecialByMonth({})
    setSpecialErrors({})
    // Erros dos eventos e das contas ficam no idioma antigo: limpa e relê (o efeito dos eventos relê o mês sem erro).
    setErrors({})
    if (billsError) retryBills()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language])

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
  const upcoming = useMemo(() => buildUpcoming(events ?? [], specialByMonth[from] ?? [], bills ?? [], today),
    [events, specialByMonth, from, bills, today])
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

  /** Troca (mesmo `id`) ou acrescenta o evento nos meses já carregados, pelos dias que ele ocupa, sem reler o Google. */
  function putEvent(event: CalendarEvent) {
    const days = eventDays(event)
    setByMonth((current) => Object.fromEntries(Object.entries(current).map(([key, list]) => {
      const end = addDays(key, GRID_DAYS)
      const rest = list.filter((item) => item.id !== event.id)
      return [key, days.some((day) => day >= key && day < end) ? [...rest, event] : rest]
    })))
    return days
  }

  function saved(event: CalendarEvent) {
    const days = putEvent(event)
    if (!days.includes(selected)) {
      setSelected(days[0])
      const [year, month] = days[0].split('-').map(Number)
      setView({ year, month: month - 1 })
    }
    setForm(null)
  }

  function openDay(day: string) {
    setSelected(day)
    setDayOpen(true)
  }

  function closeDay() {
    setGoneNotice(false)
    setDayOpen(false)
    setForm(null)
    setConfirmingId(null)
  }

  function eventGone(id: string) {
    deleted.current.add(id)
    setByMonth((current) => Object.fromEntries(Object.entries(current)
      .map(([key, list]) => [key, list.filter((item) => item.id !== id)])))
  }

  /** O evento sumiu do Google durante a edição: tira da tela e volta à lista do dia. */
  function editedGone(id: string) {
    eventGone(id)
    setForm(null)
    setGoneNotice(true)
  }

  /** O evento sumiu do Google ao marcar como feito: tira da tela e avisa na janela. */
  function toggledGone(id: string) {
    eventGone(id)
    setGoneNotice(true)
  }

  function retrySpecial() {
    setSpecialErrors((current) => Object.fromEntries(Object.entries(current).filter(([key]) => key !== from)))
  }

  function retry() {
    setErrors((current) => Object.fromEntries(Object.entries(current).filter(([key]) => key !== from)))
  }

  return (
    <div className="calendar-layout">
      <section className="panel calendar-month" aria-label={t('calendar.month')}>
        <div className="calendar-toolbar">
          <Button type="button" variant="secondary" aria-label={t('calendar.previous_month')}
            onClick={() => showMonth(view.year, view.month - 1)}>&lt;</Button>
          <h2 aria-live="polite">{t('calendar.month_year', { month: monthName(view.month), year: view.year })}</h2>
          <Button type="button" variant="secondary" aria-label={t('calendar.next_month')}
            onClick={() => showMonth(view.year, view.month + 1)}>&gt;</Button>
          <Button type="button" variant="secondary" className="calendar-today"
            onClick={() => showMonth(Number(today.slice(0, 4)), Number(today.slice(5, 7)) - 1, today)}>{t('calendar.today')}</Button>
        </div>
        <div className="calendar-grid" role="group" aria-label={t('calendar.month_year', { month: monthName(view.month), year: view.year })}>
          {weekdays.map((name) => <span key={name} className="calendar-weekday">{t(name)}</span>)}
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
                aria-label={`${dayLabel(day)}${count ? `, ${count} ${t(count === 1 ? 'calendar.event_one' : 'calendar.event_other')}` : ''}${billCount ? `, ${billCount} ${t(billCount === 1 ? 'calendar.bill_one' : 'calendar.bill_other')}` : ''}${birthdayCount ? `, ${birthdayCount} ${t(birthdayCount === 1 ? 'calendar.birthday_one' : 'calendar.birthday_other')}` : ''}${holidayCount ? `, ${holidayCount} ${t(holidayCount === 1 ? 'calendar.holiday_one' : 'calendar.holiday_other')}` : ''}`}
                onClick={() => openDay(day)}>
                <span>{Number(day.slice(8))}</span>
                {(count > 0 || billCount > 0 || special.length > 0) && (
                  <span className="calendar-marks" aria-hidden="true">
                    {count > 0 && <span className="calendar-dot">{eventEmoji('event', dayEventEmoji(byDay.get(day) ?? []))}</span>}
                    {billCount > 0 && <span className="calendar-bill-mark">{eventEmoji('bill')}</span>}
                    {birthdayCount > 0 && <span className="calendar-birthday-mark">{eventEmoji('birthday')}</span>}
                    {holidayCount > 0 && <span className="calendar-holiday-mark">{eventEmoji('holiday', special.find((item) => item.kind === 'HOLIDAY')?.emoji)}</span>}
                  </span>
                )}
              </button>
            )
          })}
        </div>
        {!loading && (
          <section className="calendar-upcoming" aria-label={t('calendar.upcoming_title')}>
            <h3>{t('calendar.upcoming_title')} <span aria-hidden="true">✨</span></h3>
            {upcoming.length === 0 ? <EmptyState>{t('calendar.upcoming_empty')}</EmptyState> : (
              <ul className="calendar-upcoming-list">
                {upcoming.map((item) => <AgendaItem key={item.id} item={item} whenLabel={dayLabelFor(item.day, today)} />)}
              </ul>
            )}
          </section>
        )}
        {specialError && (
          <div className="calendar-error">
            <Message tone="error">{specialError}</Message>
            <Button type="button" variant="secondary" onClick={retrySpecial}>{t('calendar.try_again')}</Button>
          </div>
        )}
        {loading && <Message>{t('calendar.loading_events')}</Message>}
        {error && (
          <div className="calendar-error">
            <Message tone="error">{error}</Message>
            <Button type="button" variant="secondary" onClick={retry}>{t('calendar.try_again')}</Button>
          </div>
        )}
      </section>
      {dayOpen && (
        <CalendarDayDialog title={dayLabel(selected)} onClose={closeDay} expanded={form !== null}>
          {form === null && (
            <>
              {goneNotice && <Message tone="error">{t('calendar.event_not_found')}</Message>}
              {!loading && !error && dayEvents.length === 0 && dayBills.length === 0 && daySpecial.length === 0 && (
                <EmptyState>{t('calendar.empty_day')}</EmptyState>
              )}
              {loading && <Message>{t('calendar.loading_events')}</Message>}
              {error && <Message tone="error">{error}</Message>}
              {(dayEvents.length > 0 || dayBills.length > 0 || daySpecial.length > 0) && (
                <ul className="calendar-events calendar-day-list">
                  {dayBirthdays.map((item, index) => (
                    <li key={`birthday-${index}-${item.title}`} className="calendar-event calendar-birthday calendar-event--plain">
                      <span aria-hidden="true">{eventEmoji('birthday')}</span>
                      <strong>{item.title}</strong>
                      <span>{t('calendar.all_day')}</span>
                    </li>
                  ))}
                  {dayHolidays.map((item, index) => (
                    <li key={`holiday-${index}-${item.title}`} className="calendar-event calendar-holiday calendar-event--plain">
                      <span aria-hidden="true">{eventEmoji('holiday', item.emoji)}</span>
                      <strong>{item.title}</strong>
                      <span>{t('calendar.all_day')}</span>
                    </li>
                  ))}
                  {dayBills.map((bill) => (
                    <li key={`bill-${bill.id}`} className="calendar-event calendar-bill calendar-event--plain">
                      <span aria-hidden="true">{eventEmoji('bill')}</span>
                      <strong>{bill.name}</strong>
                      <span>{t('calendar.bill_label')}</span>
                    </li>
                  ))}
                  {dayEvents.map((event) => (
                    <CalendarEventItem key={event.id} event={event} confirming={confirmingId === event.id}
                      onAskConfirm={setConfirmingId} onDeleted={eventGone} onReconnect={onReconnect}
                      onChanged={putEvent} onGone={toggledGone} onEdit={(item) => setForm({ kind: 'event', event: item })} />
                  ))}
                </ul>
              )}
              <div className="calendar-day-actions">
                <Button type="button" variant="secondary" onClick={() => setForm({ kind: 'event' })}>{t('calendar.add_event')}</Button>
                <Button type="button" variant="secondary" onClick={() => setForm({ kind: 'bill' })}>{t('calendar.add_bill')}</Button>
              </div>
            </>
          )}
          {form?.kind === 'event' && (
            <CalendarEventForm key={form.event?.id ?? selected} initialDate={selected} event={form.event} onSaved={saved}
              onCancel={() => setForm(null)} onReconnect={onReconnect} onMissing={editedGone} />
          )}
          {form?.kind === 'bill' && (
            <BillReminderForm key={form.bill?.id ?? selected} bill={form.bill} initialDay={Number(selected.slice(8))}
              onSaved={billSaved} onCancel={() => setForm(null)} onMissing={billGone} />
          )}
        </CalendarDayDialog>
      )}
      <BillReminderList bills={bills} error={billsError} onRetry={retryBills}
        onEdit={(bill) => { setForm({ kind: 'bill', bill }); setDayOpen(true) }} onDeleted={billGone} />
    </div>
  )
}
