import { useEffect, useMemo, useRef, useState } from 'react'
import type { PastelTone } from '../components/avatars'
import { AboveUsual, Categories, Markets, MonthChart, Products } from '../components/InsightsBlocks'
import { Button, EmptyState, LoadError, Message } from '../components/Visual'
import { monthName } from '../services/calendarDates'
import { buildInsights, currentMonth, formatCents, monthLabel, monthOf, sameText, shiftMonth, variationText } from '../services/insights'
import { listPurchases } from '../services/purchase'
import type { Purchase } from '../types/purchase'
import { navigateHash } from '../shoppingRoute'
import { useI18n } from '../i18n/I18nContext'
import { useLanguageChange } from '../i18n/useLanguageChange'

function SummaryCard({ tone, emoji, label, value, note }: { tone: PastelTone; emoji: string; label: string; value: string; note?: string }) {
  return (
    <section className={`stat-card insight-card pastel pastel--${tone}`}>
      <span className="stat-head"><span className="stat-emoji" aria-hidden="true">{emoji}</span><span className="stat-title insight-label">{label}</span></span>
      <strong className="stat-value insight-value">{value}</strong>
      {note && <span className="stat-note insight-note">{note}</span>}
    </section>
  )
}

/** Só leitura: tudo é derivado de `GET /families/me/purchases` (Feature 032). */
export function InsightsPage() {
  const { t, language } = useI18n()
  const [purchases, setPurchases] = useState<Purchase[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [expired, setExpired] = useState(false)
  const [month, setMonth] = useState(() => currentMonth())

  const mounted = useRef(true)
  function load() {
    void listPurchases().then((result) => {
      if (!mounted.current) return
      if (result.ok) setPurchases(result.purchases)
      else { setError(result.message); setExpired(result.authExpired === true) }
      setLoading(false)
    })
  }

  function retry() {
    setError(null)
    setExpired(false)
    setLoading(true)
    load()
  }

  useEffect(() => {
    mounted.current = true
    load()
    return () => { mounted.current = false }
  }, [])

  // Troca de idioma: o erro em estado volta no idioma antigo; limpa e relê.
  useLanguageChange(() => {
    if (!error) return
    retry()
  })

  const insights = useMemo(() => buildInsights(purchases, month), [purchases, month, language]) // eslint-disable-line react-hooks/exhaustive-deps
  const lastMonth = useMemo(() => purchases.reduce((max, purchase) => monthOf(purchase.date) > max ? monthOf(purchase.date) : max,
    currentMonth()), [purchases])
  const previousName = monthName(Number(insights.previousMonth.slice(5, 7)) - 1)
  const signed = (delta: number) => `${delta > 0 ? '+' : ''}${delta}`
  const countNote = insights.purchaseCountDelta === null ? t('insights.no_previous')
    : insights.purchaseCountDelta === 0 ? sameText(insights.partial, insights.cutoffDay, insights.previousMonth)
      : t(insights.partial ? 'insights.delta_window' : 'insights.delta_closed', { delta: signed(insights.purchaseCountDelta), day: insights.cutoffDay, month: previousName })

  return (
    <>
      <div className="page-heading">
        <div>
          <h1><span className="page-emoji" aria-hidden="true">📊</span>{t('insights.title')}</h1>
        </div>
      </div>
      {loading ? <Message>{t('insights.loading')}</Message> : error ? <LoadError message={error} onRetry={retry} canRetry={!expired} /> : purchases.length === 0 ? (
        <EmptyState action={<Button type="button" onClick={() => navigateHash('#shopping-list/receipt')}>{t('empty.read_receipt')}</Button>}>{t('insights.empty')}</EmptyState>
      ) : (
        <>
          <div className="month-selector" role="group" aria-label={t('insights.month')}>
            <Button type="button" variant="secondary" aria-label={t('insights.previous_month')} onClick={() => setMonth(shiftMonth(month, -1))}>‹</Button>
            <strong aria-live="polite">{monthLabel(month)}</strong>
            <Button type="button" variant="secondary" aria-label={t('insights.next_month')} disabled={month >= lastMonth} onClick={() => setMonth(shiftMonth(month, 1))}>›</Button>
          </div>
          <div className="insight-cards">
            <SummaryCard tone="lilac" emoji="💰" label={t('insights.spent')} value={formatCents(insights.totalCents)}
              note={variationText(insights.variationPercent, insights.partial, insights.cutoffDay, insights.previousMonth)
                ?? t('insights.no_previous')} />
            <SummaryCard tone="mint" emoji="🧾" label={t('insights.purchases')} value={String(insights.purchaseCount)} note={countNote} />
            <SummaryCard tone="peach" emoji="🛒" label={t('insights.per_purchase')} value={formatCents(insights.perPurchaseCents ?? 0)} note={t('insights.per_purchase_note')} />
            <SummaryCard tone="yellow" emoji="📅" label={t('insights.monthly_average')}
              value={insights.monthlyAverageCents === null ? '-' : formatCents(insights.monthlyAverageCents)}
              note={insights.monthlyAverageCents === null ? t('insights.no_history') : t('insights.monthly_average_note')} />
          </div>
          <MonthChart insights={insights} onOpen={setMonth} />
          {!insights.hasPurchases ? <EmptyState>{t('insights.no_month')}</EmptyState> : (
            <>
              <Categories insights={insights} />
              <div className="insight-sections">
                <Markets markets={insights.markets} />
                <Products products={insights.products} />
              </div>
              <AboveUsual insights={insights} />
            </>
          )}
        </>
      )}
    </>
  )
}
