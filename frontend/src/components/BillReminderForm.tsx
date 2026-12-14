import { useState, type FormEvent } from 'react'
import { createBillReminder, updateBillReminder } from '../services/billReminders'
import type { BillReminder } from '../types/calendar'
import { Button, Field, Message } from './Visual'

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
  const [name, setName] = useState(bill?.name ?? '')
  const [dueDay, setDueDay] = useState(String(bill?.dueDay ?? initialDay))
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const title = bill ? 'Edit bill' : 'New bill'

  function validate(): string | null {
    if (!name.trim()) return 'Enter a name.'
    if (name.trim().length > 100) return 'The name can have up to 100 characters.'
    const day = Number(dueDay)
    if (!dueDay.trim() || !Number.isInteger(day) || day < 1 || day > 31) return 'The due day must be from 1 to 31.'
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
    <form className="panel calendar-form" onSubmit={(event) => void submit(event)} noValidate aria-label={title}>
      <h2>{title}</h2>
      <Field label="Name" value={name} maxLength={100} onChange={(event) => setName(event.target.value)} />
      <Field label="Due day" type="number" inputMode="numeric" min={1} max={31} value={dueDay}
        onChange={(event) => setDueDay(event.target.value)} />
      {error && <Message tone="error">{error}</Message>}
      <div className="calendar-form-actions">
        <Button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save bill'}</Button>
        <Button type="button" variant="secondary" disabled={saving} onClick={onCancel}>Cancel</Button>
      </div>
    </form>
  )
}
