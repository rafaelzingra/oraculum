import { useEffect, useMemo, useState } from 'react'
import { Button, EmptyState, Message, Panel } from '../components/Visual'
import { buildInsights, currentMonth, formatCents, monthLabel, monthOf, shiftMonth } from '../services/insights'
import { listPurchases } from '../services/purchase'
import type { Purchase } from '../types/purchase'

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
          </div>
          {!insights.hasPurchases && <EmptyState>No purchases in this month.</EmptyState>}
        </>
      )}
    </>
  )
}
