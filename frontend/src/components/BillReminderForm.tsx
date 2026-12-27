import { useState, type FormEvent } from 'react'
import { createBillReminder, updateBillReminder } from '../services/billReminders'
import type { BillReminder } from '../types/calendar'
import { Button, Field, Message } from './Visual'
import { useI18n } from '../i18n/I18nContext'
import { useLanguageChange } from '../i18n/useLanguageChange'

type Props = {
  /** Conta em edição; sem ela o formulário cria uma conta. */
  bill?: BillReminder
  initialDay: number
  onSaved: (bill: BillReminder) => void
  onCancel: () => void
  /** A conta editada já não existe no servidor. */
  onMissing?: (id: string) => void
}

/** Formulário "+ Bill" e "Edit". Falhas mantêm o formulário aberto com os dados digitados. */
export function BillReminderForm({ bill, initialDay, onSaved, onCancel, onMissing }: Props) {
  const { t } = useI18n()
  const [name, setName] = useState(bill?.name ?? '')
  const [dueDay, setDueDay] = useState(String(bill?.dueDay ?? initialDay))
  const [error, setError] = useState<string | null>(null)
  // Erro já traduzido em estado: some na troca de idioma (044); o formulário fica.
  useLanguageChange(() => setError(null))
  const [saving, setSaving] = useState(false)
  const title = bill ? t('bill.edit') : t('bill.new')

  function validate(): string | null {
    if (!name.trim()) return t('bill.enter_name')
    if (name.trim().length > 100) return t('bill.name_long')
    const day = Number(dueDay)
    if (!dueDay.trim() || !Number.isInteger(day) || day < 1 || day > 31) return t('bill.day_range')
    return null
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (saving) return
    const problem = validate()
    setError(problem)
    if (problem) return
    setSaving(true)
    const body = { name: name.trim(), dueDay: Number(dueDay) }
    const result = bill ? await updateBillReminder(bill.id, body) : await createBillReminder(body)
    setSaving(false)
    if (result.ok) onSaved(result.bill)
    else {
      setError(result.message)
      if (bill && result.notFound) onMissing?.(bill.id)
    }
  }

  return (
    <form className="calendar-form" onSubmit={(event) => void submit(event)} noValidate aria-label={title}>
      <h3>{title}</h3>
      <Field label={t('bill.name')} value={name} maxLength={100} onChange={(event) => setName(event.target.value)} />
      <Field label={t('bill.due_day')} type="number" inputMode="numeric" min={1} max={31} value={dueDay}
        onChange={(event) => setDueDay(event.target.value)} />
      <Message>{t('bill.repeats')}</Message>
      {error && <Message tone="error">{error}</Message>}
      <div className="calendar-form-actions">
        <Button type="submit" disabled={saving}>{saving ? t('bill.saving') : t('bill.save')}</Button>
        <Button type="button" variant="secondary" disabled={saving} onClick={onCancel}>{t('bill.cancel')}</Button>
      </div>
    </form>
  )
}
