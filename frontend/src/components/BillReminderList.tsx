import { useState } from 'react'
import { deleteBillReminder } from '../services/billReminders'
import type { BillReminder } from '../types/calendar'
import { Button, EmptyState, Message } from './Visual'
import { IconButton } from './IconButton'
import { Pagination } from './Pagination'
import { usePagination } from '../pagination'
import { useI18n } from '../i18n/I18nContext'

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
  const { t } = useI18n()
  const [confirming, setConfirming] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  // Recolhida por padrão (US4): as contas já aparecem no dia e nos próximos.
  const [open, setOpen] = useState(false)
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
    } else setNotice(result.message ?? t('bill.delete_failed'))
  }

  return (
    <section className="panel calendar-bills" aria-label={t('bill.section')}>
      <h2 tabIndex={-1} ref={pagination.headingRef}>
        <button type="button" className="calendar-bills-toggle" aria-expanded={open} aria-controls="calendar-bill-list"
          onClick={() => setOpen((current) => !current)}>
          {bills ? t('calendar.bills_toggle', { count: bills.length }) : t('bill.section')}
        </button>
      </h2>
      {error && (
        <div className="calendar-error">
          <Message tone="error">{error}</Message>
          <Button type="button" variant="secondary" onClick={onRetry}>{t('calendar.try_again')}</Button>
        </div>
      )}
      {!error && !bills && <Message>{t('bill.loading')}</Message>}
      {notice && <Message tone="error">{notice}</Message>}
      <div id="calendar-bill-list" hidden={!open}>
      {bills && bills.length === 0 && <EmptyState>{t('bill.empty')}</EmptyState>}
      {bills && bills.length > 0 && (
        <ul className="calendar-events">
          {pagination.pageItems.map((bill) => (
            <li key={bill.id} className="calendar-event calendar-bill">
              <strong>{bill.name}</strong>
              <span>{t('bill.due_day_label', { day: bill.dueDay })}</span>
              {confirming === bill.id ? (
                <div className="calendar-form-actions">
                  <Button type="button" variant="danger" disabled={busy}
                    aria-label={t('bill.confirm_delete', { name: bill.name })} onClick={() => void remove(bill)}>{t('bill.delete')}</Button>
                  <Button type="button" variant="secondary" disabled={busy} onClick={() => setConfirming(null)}>
                    {t('bill.keep')}
                  </Button>
                </div>
              ) : (
                <div className="bill-actions">
                  <IconButton icon="edit" label={t('bill.edit_aria', { name: bill.name })}
                    onClick={() => { setNotice(null); setConfirming(null); onEdit(bill) }} />
                  <IconButton icon="close" variant="danger" label={t('bill.delete_aria', { name: bill.name })}
                    onClick={() => { setNotice(null); setConfirming(bill.id) }} />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {bills && bills.length > 0 && <Pagination pagination={pagination} />}
      </div>
    </section>
  )
}
