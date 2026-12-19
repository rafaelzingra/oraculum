import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { AgendaItem } from '../components/AgendaItem'
import { Avatar } from '../components/Avatar'
import type { PastelTone } from '../components/avatars'
import { greetingFor } from '../components/greeting'
import { StatCard } from '../components/StatCard'
import { Button, EmptyState, Panel } from '../components/Visual'
import { formatLongDate } from '../i18n/format'
import { useI18n } from '../i18n/I18nContext'
import { translate } from '../i18n/translate'
import {
  dayLabelFor, loadEvents, loadList, loadMembers, loadPantry, loadSpent, loadToday, todayKey,
  type Block, type EventsSummary, type NextEvent, type PantrySummary, type SpentSummary,
} from '../services/dashboard'
import type { AgendaItemData } from '../components/eventEmoji'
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
          <span className="message-text" role="alert">{block.message}</span>
          <Button type="button" variant="secondary" onClick={onRetry}>{t('dashboard.try_again')}</Button>
        </>
      )}
    </StatCard>
  )
}

function variationNote(percent: number | null) {
  if (percent === null) return undefined
  return percent === 0 ? translate('dashboard.same_month') : translate('dashboard.vs_previous', { percent: `${percent > 0 ? '+' : ''}${percent}` })
}

function NextEvents({ block, onRetry }: { block: Block<EventsSummary> | null; onRetry: () => void }) {
  const { t } = useI18n()
  let body: ReactNode
  if (block === null) body = <p className="insight-note" role="status">{t('dashboard.loading')}</p>
  else if (block.state === 'error') {
    body = (
      <>
        <p className="insight-note" role="alert">{block.message}</p>
        <Button type="button" variant="secondary" onClick={onRetry}>{t('dashboard.try_again')}</Button>
      </>
    )
  } else if (block.state === 'notConnected') body = <EmptyState>{t('dashboard.cal_not_connected')}</EmptyState>
  else if (block.state === 'reconnect') body = <EmptyState>{t('dashboard.cal_reconnect')}</EmptyState>
  else if (block.value.next.length === 0) body = <EmptyState>{t('dashboard.no_events')}</EmptyState>
  else {
    body = (
      <ul className="list">
        {block.value.next.map((event: NextEvent) => (
          <li key={event.id} className="dashboard-event">
            <strong>{event.title}</strong>
            <span className="insight-note">{event.dayLabel}, {event.timeLabel}</span>
          </li>
        ))}
      </ul>
    )
  }
  return (
    <Panel className="dashboard-events">
      <div className="panel-heading"><h2>{t('dashboard.next_events')}</h2></div>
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

function TodayInFamily({ block, onRetry }: { block: Block<AgendaItemData[]> | null; onRetry: () => void }) {
  const { t } = useI18n()
  const today = todayKey()
  let body: ReactNode
  if (block === null) body = <p className="insight-note" role="status">{t('dashboard.loading')}</p>
  else if (block.state === 'error') {
    body = (
      <>
        <p className="insight-note" role="alert">{block.message}</p>
        <Button type="button" variant="secondary" onClick={onRetry}>{t('dashboard.try_again')}</Button>
      </>
    )
  } else if (block.state !== 'ok' || block.value.length === 0) {
    body = <EmptyState>{t('dashboard.today_empty')} <span aria-hidden="true">🌿</span></EmptyState>
  } else {
    body = (
      <ul className="today-list">
        {block.value.map((item) => <AgendaItem key={item.id} item={item} whenLabel={dayLabelFor(item.day, today)} />)}
      </ul>
    )
  }
  return (
    <Panel className="dashboard-today">
      <div className="panel-heading"><h2>{t('dashboard.today_title')} <span aria-hidden="true">🏡</span></h2></div>
      {body}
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
  const today = useBlock(loadToday)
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
          render={(value) => ({ value: value.total, note: variationNote(value.variationPercent) })} />
      </div>
      <TodayInFamily block={today.block} onRetry={today.retry} />
      <NextEvents block={eventsBlock.block} onRetry={eventsBlock.retry} />
    </>
  )
}
