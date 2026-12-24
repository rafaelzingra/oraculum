import { useEffect, useRef, useState } from 'react'
import { deleteBillReminder } from '../services/billReminders'
import type { BillReminder } from '../types/calendar'
import { useI18n } from '../i18n/I18nContext'
import { usePointerFine } from '../hooks/usePointerFine'
import { Button, Message } from './Visual'
import { IconButton } from './IconButton'
import { eventEmoji } from './eventEmoji'

type Props = {
  bill: BillReminder
  /** Item de um "Vem aí": vem à vista. */
  focused?: boolean
  onEdit: (bill: BillReminder) => void
  onDeleted: (id: string) => void
}

/** Conta do dia: tocar mostra lápis e lixeira na própria linha; apagar confirma na linha (Feature 066, regras da 030). */
export function CalendarBillItem({ bill, focused = false, onEdit, onDeleted }: Props) {
  const { t } = useI18n()
  const pointerFine = usePointerFine()
  const [expanded, setExpanded] = useState(focused)
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const row = useRef<HTMLLIElement>(null)
  const actionsId = `bill-actions-${bill.id}`

  useEffect(() => {
    if (!focused) return
    setExpanded(true)
    row.current?.scrollIntoView({ block: 'start' })
  }, [focused])

  async function remove() {
    if (busy) return
    setBusy(true)
    setNotice(null)
    const result = await deleteBillReminder(bill.id)
    setBusy(false)
    if (result.ok || result.notFound) onDeleted(bill.id)
    else {
      setConfirming(false)
      setNotice(result.message ?? t('bill.delete_failed'))
    }
  }

  const showActions = !confirming && (pointerFine || expanded)

  return (
    <li ref={row} className="calendar-event calendar-event-item calendar-bill">
      <div className="calendar-event-row calendar-event-row--plain">
        <button type="button" className="calendar-event-summary" aria-expanded={expanded}
          aria-controls={showActions ? actionsId : undefined} onClick={() => setExpanded((current) => !current)}>
          <span className="calendar-event-time">{t('calendar.bill_label')}</span>
          <strong className="calendar-event-title"><span aria-hidden="true">{eventEmoji('bill')}</span> {bill.name}</strong>
        </button>
        {showActions && (
          <div className="calendar-event-actions" id={actionsId}>
            <IconButton icon="edit" label={t('bill.edit_aria', { name: bill.name })}
              onClick={() => { setNotice(null); onEdit(bill) }} />
            <IconButton icon="trash" variant="danger" label={t('bill.delete_aria', { name: bill.name })}
              onClick={() => { setNotice(null); setConfirming(true) }} />
          </div>
        )}
        {confirming && (
          <div className="calendar-event-confirm">
            <Button type="button" variant="danger" disabled={busy} aria-label={t('bill.confirm_delete', { name: bill.name })}
              onClick={() => void remove()}>{t('bill.delete')}</Button>
            <Button type="button" variant="secondary" disabled={busy} onClick={() => setConfirming(false)}>{t('bill.keep')}</Button>
          </div>
        )}
      </div>
      {notice && <Message tone="error">{notice}</Message>}
    </li>
  )
}
