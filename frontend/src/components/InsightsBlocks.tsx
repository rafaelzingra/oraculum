import { useState, type CSSProperties } from 'react'
import { EmptyState, Panel } from './Visual'
import { useI18n } from '../i18n/I18nContext'
import { formatNumber } from '../i18n/format'
import { monthName } from '../services/calendarDates'
import { formatCents, monthLabel, sameText, type CategoryShare, type Insights, type MarketShare, type ProductRow } from '../services/insights'
import { categoryEmoji, unitLabel } from '../types/product'

const VISIBLE_CATEGORIES = 5

const monthAbbreviation = (month: string) => monthName(Number(month.slice(5, 7)) - 1).slice(0, 3)
const purchasesText = (t: ReturnType<typeof useI18n>['t'], count: number) => t(count === 1 ? 'insights.purchase_one' : 'insights.purchase_other', { count })

function Heading({ emoji, children }: { emoji: string; children: string }) {
  return <div className="panel-heading"><h2><span className="page-emoji" aria-hidden="true">{emoji}</span>{children}</h2></div>
}

/** Gráfico de barras em HTML e CSS: seis meses, o aberto mais forte, média tracejada na mesma escala. */
export function MonthChart({ insights, onOpen }: { insights: Insights; onOpen: (month: string) => void }) {
  const { t } = useI18n()
  const bars = insights.sixMonths
  if (!bars) return null
  const average = insights.monthlyAverageCents
  const max = Math.max(1, average ?? 0, ...bars.map((bar) => bar.cents))
  return (
    <Panel className="insight-chart">
      <Heading emoji="📈">{t('insights.chart_title')}</Heading>
      <div className="month-chart">
        <ol className="month-bars">
          {bars.map((bar) => {
            const open = bar.month === insights.month
            return (
              <li key={bar.month}>
                <button type="button" className={`month-bar${open ? ' month-bar--open' : ''}`} aria-current={open ? 'true' : undefined}
                  aria-label={t('insights.bar_label', { month: monthLabel(bar.month), value: formatCents(bar.cents) })} onClick={() => onOpen(bar.month)}>
                  <span className="month-bar-value" aria-hidden="true">{open ? formatNumber(Math.round(bar.cents / 100)) : ''}</span>
                  <span className="month-bar-track" aria-hidden="true"><span className="month-bar-fill" style={{ height: `${(bar.cents * 100) / max}%` }} /></span>
                  <span className="month-bar-month" aria-hidden="true">{monthAbbreviation(bar.month)}</span>
                </button>
              </li>
            )
          })}
        </ol>
        {average !== null && <span className="month-average-line" aria-hidden="true" style={{ '--ratio': average / max } as CSSProperties} />}
      </div>
      <p className="insight-note">
        {average === null ? t('insights.chart_legend') : t('insights.chart_legend_average', { value: formatCents(average) })}
      </p>
    </Panel>
  )
}

function deltaText(t: ReturnType<typeof useI18n>['t'], insights: Insights, share: CategoryShare): string {
  const percent = `${share.percent}%`
  if (share.deltaCents === null) return percent
  if (share.deltaCents === 0) return `${percent} · ${sameText(insights.partial, insights.cutoffDay, insights.previousMonth)}`
  const signed = `${share.deltaCents > 0 ? '+' : '-'}${formatCents(Math.abs(share.deltaCents))}`
  const key = insights.partial ? 'insights.delta_window' : 'insights.delta_closed'
  return `${percent} · ${t(key, { delta: signed, day: insights.cutoffDay, month: monthName(Number(insights.previousMonth.slice(5, 7)) - 1) })}`
}

/** Última linha das categorias (Feature 089): o que o total da nota tem a mais ou a menos que os itens. */
function UndetailedRow({ insights }: { insights: Insights }) {
  const { t } = useI18n()
  const cents = insights.undetailedCents
  const percent = insights.totalCents > 0 ? Math.round((Math.abs(cents) * 100) / insights.totalCents) : 0
  return (
    <li className="insight-row" data-testid="undetailed-row">
      <div className="insight-row-head">
        <span><span aria-hidden="true">🧾 </span>{cents > 0 ? t('insights.undetailed') : t('insights.receipt_discount')}</span>
        <strong>{cents < 0 ? '-' : ''}{formatCents(Math.abs(cents))}</strong>
      </div>
      <div className="insight-bar" aria-hidden="true"><span style={{ width: `${percent}%` }} /></div>
      <span className="insight-note">{`${percent}%`}</span>
    </li>
  )
}

export function Categories({ insights }: { insights: Insights }) {
  const { t } = useI18n()
  const [expanded, setExpanded] = useState(false)
  const all = insights.categories
  const shown = expanded ? all : all.slice(0, VISIBLE_CATEGORIES)
  const others = all.slice(VISIBLE_CATEGORIES)
  return (
    <Panel>
      <Heading emoji="🧺">{t('insights.where_money')}</Heading>
      <ul className="list">
        {shown.map((share) => (
          <li key={share.key} className="insight-row">
            <div className="insight-row-head"><span><span aria-hidden="true">{categoryEmoji(share.key)} </span>{share.label}</span><strong>{formatCents(share.cents)}</strong></div>
            <div className="insight-bar" aria-hidden="true"><span style={{ width: `${share.percent}%` }} /></div>
            <span className="insight-note">{deltaText(t, insights, share)}</span>
          </li>
        ))}
        {expanded && insights.undetailedCents !== 0 && <UndetailedRow insights={insights} />}
      </ul>
      {others.length > 0 && (
        <button type="button" className="insight-more" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          {expanded ? t('insights.hide_others')
            : t('insights.see_others', { count: others.length, value: formatCents(others.reduce((sum, share) => sum + share.cents, 0)) })}
        </button>
      )}
      {!expanded && insights.undetailedCents !== 0 && <ul className="list"><UndetailedRow insights={insights} /></ul>}
    </Panel>
  )
}

export function Markets({ markets }: { markets: MarketShare[] }) {
  const { t } = useI18n()
  return (
    <Panel>
      <Heading emoji="🏪">{t('insights.by_market')}</Heading>
      <ul className="list">
        {markets.map((market) => (
          <li key={market.key} className="insight-row">
            <div className="insight-row-head"><span>{market.label}</span><strong>{formatCents(market.cents)}</strong></div>
            <div className="insight-bar" aria-hidden="true"><span style={{ width: `${market.percent}%` }} /></div>
            <span className="insight-note">{t('insights.market_note', { purchases: purchasesText(t, market.purchases), value: formatCents(market.averageCents) })}</span>
          </li>
        ))}
      </ul>
    </Panel>
  )
}

export function Products({ products }: { products: Insights['products'] }) {
  const { t } = useI18n()
  const [by, setBy] = useState<'count' | 'spend'>('count')
  const rows: ProductRow[] = by === 'count' ? products.byCount : products.bySpend
  return (
    <Panel>
      <Heading emoji="⭐">{t('insights.products_title')}</Heading>
      <div className="insight-toggle" role="group" aria-label={t('insights.products_title')}>
        <button type="button" aria-pressed={by === 'count'} onClick={() => setBy('count')}>{t('insights.most_bought')}</button>
        <button type="button" aria-pressed={by === 'spend'} onClick={() => setBy('spend')}>{t('insights.biggest_spend')}</button>
      </div>
      <ul className="list">
        {rows.map((row) => (
          <li key={row.id} className="insight-row insight-row--line">
            <span className="insight-row-name"><span aria-hidden="true">{categoryEmoji(row.category)} </span>{row.name}</span>
            <span className="insight-note">{by === 'count' ? purchasesText(t, row.purchases) : formatCents(row.cents)}</span>
          </li>
        ))}
      </ul>
    </Panel>
  )
}

export function AboveUsual({ insights }: { insights: Insights }) {
  const { t } = useI18n()
  return (
    <Panel>
      <Heading emoji="👀">{t('insights.above_usual')}</Heading>
      {insights.aboveUsual.length === 0 ? <EmptyState>{t('insights.none_above')}</EmptyState> : (
        <ul className="list">
          {insights.aboveUsual.map((entry) => (
            <li key={entry.id} className="insight-row insight-row--line">
              <span className="insight-row-name">{entry.name}</span>
              <span className="insight-note">{t('insights.above_note', { quantity: entry.quantity, unit: unitLabel(entry.unit), average: entry.average })}</span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}
