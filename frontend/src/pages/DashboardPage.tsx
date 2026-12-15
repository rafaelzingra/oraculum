import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { Button, EmptyState, Panel } from '../components/Visual'
import { useI18n } from '../i18n/I18nContext'
import { translate } from '../i18n/translate'
import {
  loadEvents, loadList, loadPantry, loadSpent, type Block, type EventsSummary, type NextEvent, type PantrySummary, type SpentSummary,
} from '../services/dashboard'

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
  title: string
  hash: string
  block: Block<T> | null
  onRetry: () => void
  render: (value: T) => { value: string; note?: string }
}

function Card<T>({ title, hash, block, onRetry, render }: CardProps<T>) {
  const { t } = useI18n()
  const shown = block?.state === 'ok' ? render(block.value)
    : block?.state === 'notConnected' ? { value: t('dashboard.not_connected') }
      : block?.state === 'reconnect' ? { value: t('dashboard.reconnect') } : null
  return (
    <Panel className="dashboard-card">
      <a className="dashboard-link" href={hash} onClick={(event) => navigate(event, hash)}>
        <span className="insight-label">{title}</span>
        {block === null ? <span className="insight-note" role="status">{t('dashboard.loading')}</span> : shown ? (
          <>
            <strong className="insight-value">{shown.value}</strong>
            {shown.note && <span className="insight-note">{shown.note}</span>}
          </>
        ) : null}
      </a>
      {block?.state === 'error' && (
        <>
          <span className="insight-note" role="alert">{block.message}</span>
          <Button type="button" variant="secondary" onClick={onRetry}>{t('dashboard.try_again')}</Button>
        </>
      )}
    </Panel>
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

/** Só leitura: resume Calendar, lista, despensa e compras (Feature 031). */
export function DashboardPage() {
  const { t } = useI18n()
  const eventsBlock = useBlock(events)
  const list = useBlock(loadList)
  const pantry = useBlock(loadPantry)
  const spent = useBlock(loadSpent)

  return (
    <>
      <div className="page-heading">
        <div>
          <h1>{t('dashboard.title')}</h1>
          <p className="subtitle">{t('dashboard.subtitle')}</p>
        </div>
      </div>
      <div className="insight-cards dashboard-cards">
        <Card<EventsSummary> title={t('dashboard.upcoming')} hash="#calendar" block={eventsBlock.block} onRetry={eventsBlock.retry}
          render={(value) => ({ value: t(value.count === 1 ? 'dashboard.event_one' : 'dashboard.event_other', { count: value.count }), note: t('dashboard.next_7') })} />
        <Card<number> title={t('dashboard.items_on_list')} hash="#shopping-list" block={list.block} onRetry={list.retry}
          render={(value) => ({ value: t(value === 1 ? 'dashboard.item_one' : 'dashboard.item_other', { count: value }), note: t('dashboard.to_buy') })} />
        <Card<PantrySummary> title={t('dashboard.running_low')} hash="#pantry" block={pantry.block} onRetry={pantry.retry}
          render={(value) => ({ value: t(value.count === 1 ? 'dashboard.product_one' : 'dashboard.product_other', { count: value.count }), note: value.outOfStock > 0 ? t('dashboard.out_of_stock', { count: value.outOfStock }) : undefined })} />
        <Card<SpentSummary> title={t('dashboard.spent')} hash="#insights" block={spent.block} onRetry={spent.retry}
          render={(value) => ({ value: value.total, note: variationNote(value.variationPercent) })} />
      </div>
      <NextEvents block={eventsBlock.block} onRetry={eventsBlock.retry} />
    </>
  )
}
