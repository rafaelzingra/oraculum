import { useEffect, useMemo, useState } from 'react'
import { Button, EmptyState, Message, Panel } from '../components/Visual'
import { buildInsights, type Share, currentMonth, formatCents, monthLabel, monthOf, shiftMonth } from '../services/insights'
import { listPurchases } from '../services/purchase'
import type { Purchase } from '../types/purchase'
import { useI18n } from '../i18n/I18nContext'
import { useLanguageChange } from '../i18n/useLanguageChange'

function ShareList({ title, shares }: { title: string; shares: Share[] }) {
  const { t } = useI18n()
  return (
    <Panel>
      <div className="panel-heading"><h2>{title}</h2></div>
      {shares.length === 0 ? <EmptyState>{t('insights.nothing')}</EmptyState> : (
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
  const { t, language } = useI18n()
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

  // Troca de idioma: o erro em estado volta no idioma antigo; limpa e relê.
  useLanguageChange(() => {
    if (!error) return
    setError(null)
    setLoading(true)
    void listPurchases().then((result) => {
      if (result.ok) setPurchases(result.purchases)
      else setError(result.message)
      setLoading(false)
    })
  })

  const insights = useMemo(() => buildInsights(purchases, month), [purchases, month, language]) // eslint-disable-line react-hooks/exhaustive-deps
  const lastMonth = useMemo(() => purchases.reduce((max, purchase) => monthOf(purchase.date) > max ? monthOf(purchase.date) : max,
    currentMonth()), [purchases])
  const variation = insights.variationPercent

  return (
    <>
      <div className="page-heading">
        <div>
          <h1>{t('insights.title')}</h1>
          <p className="subtitle">{t('insights.subtitle')}</p>
        </div>
      </div>
      {loading ? <Message>{t('insights.loading')}</Message> : error ? <Message tone="error">{error}</Message> : purchases.length === 0 ? (
        <EmptyState>{t('insights.empty')}</EmptyState>
      ) : (
        <>
          <div className="month-selector" role="group" aria-label={t('insights.month')}>
            <Button type="button" variant="secondary" onClick={() => setMonth(shiftMonth(month, -1))}>{t('insights.previous_month')}</Button>
            <strong aria-live="polite">{monthLabel(month)}</strong>
            <Button type="button" variant="secondary" disabled={month >= lastMonth} onClick={() => setMonth(shiftMonth(month, 1))}>{t('insights.next_month')}</Button>
          </div>
          <div className="insight-cards">
            <Panel className="insight-card">
              <span className="insight-label">{t('insights.total')}</span>
              <strong className="insight-value">{formatCents(insights.totalCents)}</strong>
              <span className="insight-note">
                {variation === null ? t('insights.no_previous')
                  : variation === 0 ? t('dashboard.same_month')
                    : t('dashboard.vs_previous', { percent: `${variation > 0 ? '+' : ''}${variation}` })}
              </span>
            </Panel>
            <Panel className="insight-card">
              <span className="insight-label">{t('insights.top_category')}</span>
              <strong className="insight-value">{insights.categories[0]?.label ?? '-'}</strong>
            </Panel>
            <Panel className="insight-card">
              <span className="insight-label">{t('insights.top_product')}</span>
              <strong className="insight-value">{insights.topProduct?.name ?? '-'}</strong>
              {insights.topProduct && <span className="insight-note">{t(insights.topProduct.purchases === 1 ? 'insights.purchase_one' : 'insights.purchase_other', { count: insights.topProduct.purchases })}</span>}
            </Panel>
            <Panel className="insight-card">
              <span className="insight-label">{t('insights.top_market')}</span>
              <strong className="insight-value">{insights.topMarket?.name ?? '-'}</strong>
              {insights.topMarket && <span className="insight-note">{t(insights.topMarket.purchases === 1 ? 'insights.purchase_one' : 'insights.purchase_other', { count: insights.topMarket.purchases })}</span>}
            </Panel>
          </div>
          {!insights.hasPurchases && <EmptyState>{t('insights.no_month')}</EmptyState>}
          <div className="insight-sections">
            <ShareList title={t('insights.by_category')} shares={insights.categories} />
            <ShareList title={t('insights.by_market')} shares={insights.markets} />
          </div>
          <div className="insight-sections">
            <Panel>
              <div className="panel-heading"><h2>{t('insights.trends')}</h2></div>
              {insights.trends.length === 0 ? <EmptyState>{t('insights.no_trends')}</EmptyState> : (
                <ul className="list">
                  {insights.trends.map((trend) => (
                    <li key={trend.id} className="insight-row">
                      <div className="insight-row-head"><span>{trend.name}</span><strong>{trend.percent > 0 ? '+' : ''}{trend.percent}% {t(`insights.trend_${trend.direction}` as const)}</strong></div>
                      <span className="insight-note">{t('insights.trend_range', { from: formatCents(trend.previousCents), to: formatCents(trend.currentCents) })}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
            <Panel>
              <div className="panel-heading"><h2>{t('insights.above_usual')}</h2></div>
              {insights.aboveUsual.length === 0 ? <EmptyState>{t('insights.none_above')}</EmptyState> : (
                <ul className="list">
                  {insights.aboveUsual.map((entry) => (
                    <li key={entry.id} className="insight-row">
                      <div className="insight-row-head"><span>{entry.name}</span><strong>{entry.quantity} {entry.unit}</strong></div>
                      <span className="insight-note">{t('insights.usual', { average: entry.average, unit: entry.unit })}</span>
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
