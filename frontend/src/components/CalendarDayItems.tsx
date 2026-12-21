import type { BillReminder, SpecialDate } from '../types/calendar'
import { useI18n } from '../i18n/I18nContext'
import { eventEmoji } from './eventEmoji'

type Props = { special: SpecialDate[]; bills: BillReminder[] }

/** Itens da janela do dia que não vêm do Google: aniversários, feriados e contas. */
export function CalendarDayItems({ special, bills }: Props) {
  const { t } = useI18n()
  const birthdays = special.filter((item) => item.kind === 'BIRTHDAY')
  const holidays = special.filter((item) => item.kind === 'HOLIDAY')
  return (
    <>
      {birthdays.map((item, index) => (
        <li key={`birthday-${index}-${item.title}`} className="calendar-event calendar-birthday calendar-event--plain">
          <span aria-hidden="true">{eventEmoji('birthday')}</span>
          <strong>{item.title}</strong>
          <span>{t('calendar.all_day')}</span>
        </li>
      ))}
      {holidays.map((item, index) => (
        <li key={`holiday-${index}-${item.title}`} className="calendar-event calendar-holiday calendar-event--plain">
          <span aria-hidden="true">{eventEmoji('holiday', item.emoji)}</span>
          <strong>{item.title}</strong>
          <span>{t('calendar.all_day')}</span>
        </li>
      ))}
      {bills.map((bill) => (
        <li key={`bill-${bill.id}`} className="calendar-event calendar-bill calendar-event--plain">
          <span aria-hidden="true">{eventEmoji('bill')}</span>
          <strong>{bill.name}</strong>
          <span>{t('calendar.bill_label')}</span>
        </li>
      ))}
    </>
  )
}
