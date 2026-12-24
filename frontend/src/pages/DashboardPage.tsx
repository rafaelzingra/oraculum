import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { AgendaItem } from '../components/AgendaItem'
import { Avatar } from '../components/Avatar'
import type { PastelTone } from '../components/avatars'
import { greetingFor } from '../components/greeting'
import { StatCard } from '../components/StatCard'
import { PagedList } from '../components/PagedList'
import { Button, EmptyState, Message, Panel } from '../components/Visual'
import { formatLongDate } from '../i18n/format'
import { useI18n } from '../i18n/I18nContext'
import { calendarHash } from '../services/agenda'
import { dayKey } from '../services/calendarDates'
import { currentMonth, shiftMonth, variationText } from '../services/insights'
import {
  dayLabelFor, loadAgenda, loadEvents, loadList, loadMembers, loadPantry, loadSpent,
  type AgendaView, type Block, type EventsSummary, type PantrySummary, type SpentSummary,
} from '../services/dashboard'
import type { FamilyMember } from '../types/member'

type Loader<T> = () => Promise<Block<T>>

/** Cada bloco carrega, falha e tenta de novo sozinho (Grill Q7). */
function useBlock<T>(loader: Loader<T>) {
  const { language } = useI18n()
  const [block, setBlock] = useState<Block<T> | null>(null)
  const retry = useCallback(() => {
    setBlock(null)
    void loader().then(setBlock)
  }, [loader])
  useEffect(() => {
    let active = true
    // O texto dos blocos vem pronto dos serviços: trocar o idioma relê o bloco (Q5).
    void loader().then((result) => { if (active) setBlock(result) })
    return () => { active = false }
  }, [loader, language])
  return { block, retry }
}

function navigate(event: React.MouseEvent<HTMLAnchorElement>, hash: string) {
  event.preventDefault()
  if (window.location.hash !== hash) window.history.pushState(null, '', hash)
  window.dispatchEvent(new HashChangeEvent('hashchange'))
}

type CardProps<T> = {
  emoji: string
  tone: PastelTone
  title: string
  hash: string
  block: Block<T> | null
  onRetry: () => void
  render: (value: T) => { value: string; note?: string }
}

function Card<T>({ emoji, tone, title, hash, block, onRetry, render }: CardProps<T>) {
  const { t } = useI18n()
  const shown = block?.state === 'ok' ? render(block.value)
    : block?.state === 'notConnected' ? { value: t('dashboard.not_connected') }
      : block?.state === 'reconnect' ? { value: t('dashboard.reconnect') } : null
  return (
    <StatCard emoji={emoji} tone={tone} title={title} hash={hash} onNavigate={navigate} value={shown?.value} note={shown?.note}>
      {block === null && <span className="stat-note" role="status">{t('dashboard.loading')}</span>}
      {block?.state === 'error' && (
        <>
          {/* A mensagem inteira não cabe no cartão compacto (065): fica para o leitor de tela. */}
          <span className="visually-hidden" role="alert">{block.message}</span>
          <button type="button" className="stat-retry" title={block.message} aria-label={t('dashboard.try_again')} onClick={onRetry}>
            <strong>{t('dashboard.card_failed')}</strong>
            <span className="stat-retry-action">{t('dashboard.try_again')}</span>
          </button>
        </>
      )}
    </StatCard>
  )
}

function variationNote(value: SpentSummary) {
  return variationText(value.variationPercent, value.partial, value.cutoffDay, shiftMonth(currentMonth(), -1))
}

type Period = 'soon' | 'later'

function NextEvents({ block, onRetry }: { block: Block<AgendaView> | null; onRetry: () => void }) {
  const { t } = useI18n()
  const [period, setPeriod] = useState<Period>('soon')
  const today = dayKey(new Date())
  const retryButton = <Button type="button" variant="secondary" onClick={onRetry}>{t('dashboard.try_again')}</Button>
  let body: ReactNode = null
  if (block === null) body = <p className="insight-note" role="status">{t('dashboard.loading')}</p>
  else if (block.state === 'error') body = <><Message tone="error">{block.message}</Message>{retryButton}</>
  else if (block.state === 'ok') {
    const { calendar, calendarError } = block.value
    const items = block.value[period]
    body = (
      <>
        {calendar === 'notConnected' && <Message>{t('dashboard.cal_not_connected')}</Message>}
        {calendar === 'reconnect' && <Message tone="warning">{t('dashboard.cal_reconnect')}</Message>}
        {calendarError && <><Message tone="error">{calendarError}</Message>{retryButton}</>}
        {items.length > 0 ? (
          <PagedList items={items} resetKey={period} className="calendar-upcoming-list"
            render={(item) => <AgendaItem key={item.id} item={item} whenLabel={dayLabelFor(item.day, today)} href={calendarHash(item)} onOpen={navigate} />} />
        ) : !calendarError && <EmptyState>{t(period === 'soon' ? 'dashboard.empty_soon' : 'dashboard.empty_later')}</EmptyState>}
      </>
    )
  }
  return (
    <Panel className="dashboard-events">
      <div className="panel-heading"><h2>{t('dashboard.next_events')}</h2></div>
      <div className="period-chips" role="group" aria-label={t('dashboard.period_label')}>
        {(['soon', 'later'] as const).map((option) => (
          <Button key={option} type="button" variant={period === option ? 'primary' : 'secondary'} aria-pressed={period === option}
            onClick={() => setPeriod(option)}>{t(option === 'soon' ? 'dashboard.period_soon' : 'dashboard.period_later')}</Button>
        ))}
      </div>
      {body}
      <a className="button button--secondary dashboard-calendar-link" href="#calendar" onClick={(event) => navigate(event, '#calendar')}>{t('dashboard.view_calendar')}</a>
    </Panel>
  )
}

const events: Loader<EventsSummary> = () => loadEvents()

function FamilyRow({ block, onRetry }: { block: Block<FamilyMember[]> | null; onRetry: () => void }) {
  const { t } = useI18n()
  if (block === null) return <p className="insight-note" role="status">{t('dashboard.loading')}</p>
  if (block.state === 'error') {
    return (
      <div className="dashboard-row-error">
        <p className="insight-note" role="alert">{block.message}</p>
        <Button type="button" variant="secondary" onClick={onRetry}>{t('dashboard.try_again')}</Button>
      </div>
    )
  }
  if (block.state !== 'ok' || block.value.length === 0) return null
  return (
    <ul className="avatar-row" aria-label={t('dashboard.members_label')}>
      {block.value.map((member) => <li key={member.id}><Avatar id={member.id} name={member.name} gender={member.gender} /></li>)}
    </ul>
  )
}

/** Só o que é de hoje; sem itens, a seção não aparece (carregando e erro ficam em "Próximos eventos"). */
function Today({ block }: { block: Block<AgendaView> | null }) {
  const { t } = useI18n()
  if (block?.state !== 'ok' || block.value.today.length === 0) return null
  return (
    <Panel className="dashboard-today">
      <div className="panel-heading"><h2>{t('dashboard.today_title')} <span aria-hidden="true">🏡</span></h2></div>
      <ul className="calendar-upcoming-list">
        {block.value.today.map((item) => <AgendaItem key={item.id} item={item} href={calendarHash(item)} onOpen={navigate} />)}
      </ul>
    </Panel>
  )
}

/** Só leitura: resume Calendar, lista, despensa e compras (Feature 031). */
export function DashboardPage() {
  const { t } = useI18n()
  const eventsBlock = useBlock(events)
  const list = useBlock(loadList)
  const pantry = useBlock(loadPantry)
  const spent = useBlock(loadSpent)
  const members = useBlock(loadMembers)
  const agenda = useBlock(loadAgenda)
  const greeting = greetingFor()

  return (
    <>
      <div className="greeting">
        <h1>{t(greeting.key)} <span aria-hidden="true">{greeting.emoji}</span></h1>
        <p className="greeting-date">{formatLongDate(new Date())}</p>
      </div>
      <FamilyRow block={members.block} onRetry={members.retry} />
      <div className="insight-cards dashboard-cards">
        <Card<EventsSummary> emoji="📅" tone="blue" title={t('dashboard.upcoming')} hash="#calendar" block={eventsBlock.block} onRetry={eventsBlock.retry}
          render={(value) => ({ value: t(value.count === 1 ? 'dashboard.event_one' : 'dashboard.event_other', { count: value.count }), note: t('dashboard.next_7') })} />
        <Card<number> emoji="🛒" tone="yellow" title={t('dashboard.items_on_list')} hash="#shopping-list" block={list.block} onRetry={list.retry}
          render={(value) => ({ value: t(value === 1 ? 'dashboard.item_one' : 'dashboard.item_other', { count: value }), note: t('dashboard.to_buy') })} />
        <Card<PantrySummary> emoji="🥫" tone="peach" title={t('dashboard.running_low')} hash="#pantry" block={pantry.block} onRetry={pantry.retry}
          render={(value) => ({ value: t(value.count === 1 ? 'dashboard.product_one' : 'dashboard.product_other', { count: value.count }), note: value.outOfStock > 0 ? t('dashboard.out_of_stock', { count: value.outOfStock }) : undefined })} />
        <Card<SpentSummary> emoji="💰" tone="mint" title={t('dashboard.spent')} hash="#insights" block={spent.block} onRetry={spent.retry}
          render={(value) => ({ value: value.total, note: variationNote(value) })} />
      </div>
      <Today block={agenda.block} />
      <NextEvents block={agenda.block} onRetry={agenda.retry} />
    </>
  )
}
