import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { Button, EmptyState, Panel } from '../components/Visual'
import {
  loadEvents, loadList, loadPantry, loadSpent, type Block, type EventsSummary, type NextEvent, type PantrySummary, type SpentSummary,
} from '../services/dashboard'

type Loader<T> = () => Promise<Block<T>>

/** Cada bloco carrega, falha e tenta de novo sozinho (Grill Q7). */
function useBlock<T>(loader: Loader<T>) {
  const [block, setBlock] = useState<Block<T> | null>(null)
  const retry = useCallback(() => {
    setBlock(null)
    void loader().then(setBlock)
  }, [loader])
  useEffect(() => {
    let active = true
    void loader().then((result) => { if (active) setBlock(result) })
    return () => { active = false }
  }, [loader])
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
  const shown = block?.state === 'ok' ? render(block.value)
    : block?.state === 'notConnected' ? { value: 'Not connected' }
      : block?.state === 'reconnect' ? { value: 'Reconnect' } : null
  return (
    <Panel className="dashboard-card">
      <a className="dashboard-link" href={hash} onClick={(event) => navigate(event, hash)}>
        <span className="insight-label">{title}</span>
        {block === null ? <span className="insight-note" role="status">Loading...</span> : shown ? (
          <>
            <strong className="insight-value">{shown.value}</strong>
            {shown.note && <span className="insight-note">{shown.note}</span>}
          </>
        ) : null}
      </a>
      {block?.state === 'error' && (
        <>
          <span className="insight-note" role="alert">Could not load. {block.message}</span>
          <Button type="button" variant="secondary" onClick={onRetry}>Try again</Button>
        </>
      )}
    </Panel>
  )
}

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`

function variationNote(percent: number | null) {
  if (percent === null) return undefined
  return percent === 0 ? 'Same as the previous month.' : `${percent > 0 ? '+' : ''}${percent}% vs previous month`
}

function NextEvents({ block, onRetry }: { block: Block<EventsSummary> | null; onRetry: () => void }) {
  let body: ReactNode
  if (block === null) body = <p className="insight-note" role="status">Loading...</p>
  else if (block.state === 'error') {
    body = (
      <>
        <p className="insight-note" role="alert">Could not load. {block.message}</p>
        <Button type="button" variant="secondary" onClick={onRetry}>Try again</Button>
      </>
    )
  } else if (block.state === 'notConnected') body = <EmptyState>Google Calendar is not connected.</EmptyState>
  else if (block.state === 'reconnect') body = <EmptyState>Reconnect Google Calendar to see events.</EmptyState>
  else if (block.value.next.length === 0) body = <EmptyState>No events in the next 7 days.</EmptyState>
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
      <div className="panel-heading"><h2>Next events</h2></div>
      {body}
      <a className="button button--secondary dashboard-calendar-link" href="#calendar" onClick={(event) => navigate(event, '#calendar')}>View calendar</a>
    </Panel>
  )
}

const events: Loader<EventsSummary> = () => loadEvents()

/** Só leitura: resume Calendar, lista, despensa e compras (Feature 031). */
export function DashboardPage() {
  const eventsBlock = useBlock(events)
  const list = useBlock(loadList)
  const pantry = useBlock(loadPantry)
  const spent = useBlock(loadSpent)

  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Dashboard</h1>
          <p className="subtitle">Your family at a glance.</p>
        </div>
      </div>
      <div className="insight-cards dashboard-cards">
        <Card<EventsSummary> title="Upcoming events" hash="#calendar" block={eventsBlock.block} onRetry={eventsBlock.retry}
          render={(value) => ({ value: plural(value.count, 'event', 'events'), note: 'Next 7 days' })} />
        <Card<number> title="Items on list" hash="#shopping-list" block={list.block} onRetry={list.retry}
          render={(value) => ({ value: plural(value, 'item', 'items'), note: 'To buy' })} />
        <Card<PantrySummary> title="Running low" hash="#pantry" block={pantry.block} onRetry={pantry.retry}
          render={(value) => ({ value: plural(value.count, 'product', 'products'), note: value.outOfStock > 0 ? `${value.outOfStock} out of stock` : undefined })} />
        <Card<SpentSummary> title="Spent this month" hash="#insights" block={spent.block} onRetry={spent.retry}
          render={(value) => ({ value: value.total, note: variationNote(value.variationPercent) })} />
      </div>
      <NextEvents block={eventsBlock.block} onRetry={eventsBlock.retry} />
    </>
  )
}
