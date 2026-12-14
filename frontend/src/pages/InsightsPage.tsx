import { useEffect, useMemo, useState } from 'react'
import { Button, EmptyState, Message, Panel } from '../components/Visual'
import { buildInsights, type Share, currentMonth, formatCents, monthLabel, monthOf, shiftMonth } from '../services/insights'
import { listPurchases } from '../services/purchase'
import type { Purchase } from '../types/purchase'

function ShareList({ title, shares }: { title: string; shares: Share[] }) {
  return (
    <Panel>
      <div className="panel-heading"><h2>{title}</h2></div>
      {shares.length === 0 ? <EmptyState>Nothing to show for this month.</EmptyState> : (
        <ul className="list">
          {shares.map((share) => (
            <li key={share.key} className="insight-row">
              <div className="insight-row-head"><span>{share.label}</span><strong>{formatCents(share.cents)} ({share.percent}%)</strong></div>
              <div className="insight-bar" aria-hidden="true"><span style={{ width: `${share.percent}%` }} /></div>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}

/** Só leitura: tudo é derivado de `GET /families/me/purchases` (Feature 032). */
export function InsightsPage() {
  const [purchases, setPurchases] = useState<Purchase[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [month, setMonth] = useState(() => currentMonth())

  useEffect(() => {
    let active = true
    void listPurchases().then((result) => {
      if (!active) return
      if (result.ok) setPurchases(result.purchases)
      else setError(result.message)
      setLoading(false)
    })
    return () => { active = false }
  }, [])

  const insights = useMemo(() => buildInsights(purchases, month), [purchases, month])
  const lastMonth = useMemo(() => purchases.reduce((max, purchase) => monthOf(purchase.date) > max ? monthOf(purchase.date) : max,
    currentMonth()), [purchases])
  const variation = insights.variationPercent

  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Insights</h1>
          <p className="subtitle">Where your family's money goes, month by month.</p>
        </div>
      </div>
      {loading ? <Message>Loading insights...</Message> : error ? <Message tone="error">{error}</Message> : purchases.length === 0 ? (
        <EmptyState>No purchases yet.</EmptyState>
      ) : (
        <>
          <div className="month-selector" role="group" aria-label="Month">
            <Button type="button" variant="secondary" onClick={() => setMonth(shiftMonth(month, -1))}>Previous month</Button>
            <strong aria-live="polite">{monthLabel(month)}</strong>
            <Button type="button" variant="secondary" disabled={month >= lastMonth} onClick={() => setMonth(shiftMonth(month, 1))}>Next month</Button>
          </div>
          <div className="insight-cards">
            <Panel className="insight-card">
              <span className="insight-label">Total spent</span>
              <strong className="insight-value">{formatCents(insights.totalCents)}</strong>
              <span className="insight-note">
                {variation === null ? 'No purchases in the previous month.'
                  : variation === 0 ? 'Same as the previous month.'
                    : `${variation > 0 ? '+' : ''}${variation}% vs previous month`}
              </span>
            </Panel>
            <Panel className="insight-card">
              <span className="insight-label">Top category</span>
              <strong className="insight-value">{insights.categories[0]?.label ?? '-'}</strong>
            </Panel>
            <Panel className="insight-card">
              <span className="insight-label">Most bought product</span>
              <strong className="insight-value">{insights.topProduct?.name ?? '-'}</strong>
              {insights.topProduct && <span className="insight-note">{insights.topProduct.purchases} {insights.topProduct.purchases === 1 ? 'purchase' : 'purchases'}</span>}
            </Panel>
            <Panel className="insight-card">
              <span className="insight-label">Most used market</span>
              <strong className="insight-value">{insights.topMarket?.name ?? '-'}</strong>
              {insights.topMarket && <span className="insight-note">{insights.topMarket.purchases} {insights.topMarket.purchases === 1 ? 'purchase' : 'purchases'}</span>}
            </Panel>
          </div>
          {!insights.hasPurchases && <EmptyState>No purchases in this month.</EmptyState>}
          <div className="insight-sections">
            <ShareList title="Spending by category" shares={insights.categories} />
            <ShareList title="Spending by market" shares={insights.markets} />
          </div>
          <div className="insight-sections">
            <Panel>
              <div className="panel-heading"><h2>Price trends</h2></div>
              {insights.trends.length === 0 ? <EmptyState>No price changes to show.</EmptyState> : (
                <ul className="list">
                  {insights.trends.map((trend) => (
                    <li key={trend.id} className="insight-row">
                      <div className="insight-row-head"><span>{trend.name}</span><strong>{trend.percent > 0 ? '+' : ''}{trend.percent}% {trend.direction}</strong></div>
                      <span className="insight-note">{formatCents(trend.previousCents)} to {formatCents(trend.currentCents)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
            <Panel>
              <div className="panel-heading"><h2>Bought above usual</h2></div>
              {insights.aboveUsual.length === 0 ? <EmptyState>Nothing above your usual.</EmptyState> : (
                <ul className="list">
                  {insights.aboveUsual.map((entry) => (
                    <li key={entry.id} className="insight-row">
                      <div className="insight-row-head"><span>{entry.name}</span><strong>{entry.quantity} {entry.unit}</strong></div>
                      <span className="insight-note">Usual: {entry.average} {entry.unit} per month</span>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>
        </>
      )}
    </>
  )
}
