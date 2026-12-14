import { useState } from 'react'
import { deleteBillReminder } from '../services/billReminders'
import type { BillReminder } from '../types/calendar'
import { Button, EmptyState, Message } from './Visual'
import { Pagination } from './Pagination'
import { usePagination } from '../pagination'

type Props = {
  /** `null` enquanto a lista ainda não foi lida. */
  bills: BillReminder[] | null
  error: string | null
  onRetry: () => void
  onEdit: (bill: BillReminder) => void
  onDeleted: (id: string) => void
}

/** Seção "Bills": todas as contas da família, com "Edit" e "Delete" (com confirmação). */
export function BillReminderList({ bills, error, onRetry, onEdit, onDeleted }: Props) {
  const [confirming, setConfirming] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const pagination = usePagination<BillReminder, HTMLHeadingElement>(bills ?? [])

  async function remove(bill: BillReminder) {
    if (busy) return
    setBusy(true)
    setNotice(null)
    const result = await deleteBillReminder(bill.id)
    setBusy(false)
    if (result.ok || result.notFound) {
      setConfirming(null)
      onDeleted(bill.id)
    } else setNotice(result.message ?? 'Could not delete the bill. Try again.')
  }

  return (
    <section className="panel calendar-bills" aria-label="Bills">
      <h2 tabIndex={-1} ref={pagination.headingRef}>Bills</h2>
      {error && (
        <div className="calendar-error">
          <Message tone="error">{error}</Message>
          <Button type="button" variant="secondary" onClick={onRetry}>Try again</Button>
        </div>
      )}
      {!error && !bills && <Message>Loading bills...</Message>}
      {bills && bills.length === 0 && <EmptyState>No bills yet.</EmptyState>}
      {notice && <Message tone="error">{notice}</Message>}
      {bills && bills.length > 0 && (
        <ul className="calendar-events">
          {pagination.pageItems.map((bill) => (
            <li key={bill.id} className="calendar-event calendar-bill">
              <strong>{bill.name}</strong>
              <span>Due day {bill.dueDay}</span>
              {confirming === bill.id ? (
                <div className="calendar-form-actions">
                  <Button type="button" variant="danger" disabled={busy}
                    aria-label={`Confirm delete ${bill.name}`} onClick={() => void remove(bill)}>Delete</Button>
                  <Button type="button" variant="secondary" disabled={busy} onClick={() => setConfirming(null)}>
                    Keep
                  </Button>
                </div>
              ) : (
                <div className="calendar-form-actions">
                  <Button type="button" variant="secondary" aria-label={`Edit ${bill.name}`}
                    onClick={() => { setNotice(null); setConfirming(null); onEdit(bill) }}>Edit</Button>
                  <Button type="button" variant="danger" aria-label={`Delete ${bill.name}`}
                    onClick={() => { setNotice(null); setConfirming(bill.id) }}>Delete</Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {bills && bills.length > 0 && <Pagination pagination={pagination} />}
    </section>
  )
}
