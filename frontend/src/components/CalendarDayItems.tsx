import type { SaveNoteResult } from '../services/calendar'
import type { BillReminder, SpecialDate } from '../types/calendar'
import type { AgendaKind } from './eventEmoji'
import { useI18n } from '../i18n/I18nContext'
import { eventEmoji } from './eventEmoji'
import { CalendarBillItem } from './CalendarBillItem'
import { CalendarSpecialItem } from './CalendarSpecialItem'

/** Item que a janela abre e leva à vista: o tipo e o `ref` (id do compromisso, da conta ou do feriado ou membro). */
export type FocusItem = { kind: AgendaKind; ref: string }

type Props = {
  special: SpecialDate[]
  bills: BillReminder[]
  focus?: FocusItem
  onSaveNote: (item: SpecialDate, note: string) => Promise<SaveNoteResult>
  /** Sem os dois, as contas aparecem sem ações (janela sem o Google). */
  onEditBill?: (bill: BillReminder) => void
  onBillDeleted?: (id: string) => void
}

const isFocus = (focus: FocusItem | undefined, kind: AgendaKind, ref: string) => focus?.kind === kind && focus.ref === ref

/** Itens da janela do dia que não vêm do Google: aniversários, feriados e contas. */
export function CalendarDayItems({ special, bills, focus, onSaveNote, onEditBill, onBillDeleted }: Props) {
  const { t } = useI18n()
  const birthdays = special.filter((item) => item.kind === 'BIRTHDAY')
  const holidays = special.filter((item) => item.kind === 'HOLIDAY')
  return (
    <>
      {birthdays.map((item) => (
        <CalendarSpecialItem key={`birthday-${item.ref}`} item={item} focused={isFocus(focus, 'birthday', item.ref)} onSaveNote={onSaveNote} />
      ))}
      {holidays.map((item) => (
        <CalendarSpecialItem key={`holiday-${item.ref}`} item={item} focused={isFocus(focus, 'holiday', item.ref)} onSaveNote={onSaveNote} />
      ))}
      {bills.map((bill) => onEditBill && onBillDeleted ? (
        <CalendarBillItem key={`bill-${bill.id}`} bill={bill} focused={isFocus(focus, 'bill', bill.id)}
          onEdit={onEditBill} onDeleted={onBillDeleted} />
      ) : (
        <li key={`bill-${bill.id}`} className="calendar-event calendar-bill calendar-event--plain">
          <span aria-hidden="true">{eventEmoji('bill')}</span>
          <strong>{bill.name}</strong>
          <span>{t('calendar.bill_label')}</span>
        </li>
      ))}
    </>
  )
}
