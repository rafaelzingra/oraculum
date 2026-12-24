import { useEffect, useState } from 'react'
import { listBillReminders } from '../services/billReminders'
import { listSpecialDates, saveSpecialDateNote } from '../services/calendar'
import { addDays, billsByDay, dayLabel } from '../services/calendarDates'
import type { BillReminder, SpecialDate } from '../types/calendar'
import { useI18n } from '../i18n/I18nContext'
import { CalendarDayDialog } from './CalendarDayDialog'
import { CalendarDayItems } from './CalendarDayItems'
import { EmptyState, Message } from './Visual'

type Props = { day: string; /** Convite a conectar ou reconectar, no lugar do dia vazio. */ hint: string; onClose: () => void }

type Reading = { special: SpecialDate[]; bills: BillReminder[]; errors: string[] }

/** Janela do dia sem o Google: calendário não conectado ou a reconectar (Feature 060). Sem compromissos e sem adicionar. */
export function DayWithoutGoogle({ day, hint, onClose }: Props) {
  const { t } = useI18n()
  const [reading, setReading] = useState<Reading | null>(null)

  useEffect(() => {
    let active = true
    setReading(null)
    void Promise.all([listSpecialDates(day, addDays(day, 1)), listBillReminders()]).then(([special, bills]) => {
      if (!active) return
      setReading({
        special: special.ok ? special.dates.filter((item) => item.date === day) : [],
        bills: bills.ok ? billsByDay([day], bills.bills).get(day) ?? [] : [],
        errors: [special, bills].flatMap((result) => (result.ok ? [] : [result.message])),
      })
    })
    return () => { active = false }
  }, [day])

  async function saveNote(item: SpecialDate, note: string) {
    const result = await saveSpecialDateNote(item, note)
    if (result.ok) {
      setReading((current) => current && { ...current, special: current.special.map((entry) =>
        entry.kind === item.kind && entry.ref === item.ref ? { ...entry, note: result.note } : entry) })
    }
    return result
  }

  const count = reading ? reading.special.length + reading.bills.length : 0

  return (
    <CalendarDayDialog title={dayLabel(day)} onClose={onClose}>
      {!reading && <Message>{t('calendar.loading')}</Message>}
      {reading?.errors.map((error) => <Message key={error} tone="error">{error}</Message>)}
      {reading && count === 0 && reading.errors.length === 0 && <EmptyState>{hint}</EmptyState>}
      {reading && count > 0 && (
        <ul className="calendar-events calendar-day-list">
          <CalendarDayItems special={reading.special} bills={reading.bills} onSaveNote={saveNote} />
        </ul>
      )}
    </CalendarDayDialog>
  )
}
