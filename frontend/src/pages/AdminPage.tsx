import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { Button, Message, Panel } from '../components/Visual'
import { getAdminOverview } from '../services/admin'
import type { AdminOverview, BlockStatus } from '../types/admin'
import { formatDate, formatNumber, formatTime } from '../i18n/format'
import { useI18n } from '../i18n/I18nContext'
import { useLanguageChange } from '../i18n/useLanguageChange'

type CardProps = { title: string; status: BlockStatus; readAt: string; className?: string; children: ReactNode }

/** Um card por bloco: o estado vazio e o de erro de um não afetam os outros. */
function Card({ title, status, readAt, className = '', children }: CardProps) {
  const { t } = useI18n()
  return (
    <Panel className={`admin-card ${className}`.trim()}>
      <h2 className="admin-card-title">{title}</h2>
      {status === 'error' ? <Message tone="error">{t('admin.block_error')}</Message>
        : status === 'empty' ? <p className="admin-empty">{t('admin.empty')}</p>
          : <div className="admin-card-body">{children}</div>}
      <span className="admin-read-at">{t('admin.read_at', { time: formatTime(readAt) })}</span>
    </Panel>
  )
}

function Metric({ label, value }: { label: string; value: string }) {
  return <div className="admin-metric"><span className="insight-label">{label}</span><strong className="admin-value">{value}</strong></div>
}

const percent = (value: number | null, none: string) => value === null ? none : `${formatNumber(value, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`
const usd = (value: number) => `US$ ${formatNumber(value, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

function Blocks({ overview }: { overview: AdminOverview }) {
  const { t } = useI18n()
  const { region, deploy, availability, lambda, cost, access } = overview
  return (
    <div className="admin-grid">
      <Card title={t('admin.region')} status={region.status} readAt={region.readAt}>
        <strong className="admin-value">{region.value}</strong>
      </Card>
      <Card title={t('admin.deploy')} status={deploy.status} readAt={deploy.readAt}>
        <strong className="admin-value">{t('admin.deploy_version', { version: deploy.version ?? '-' })}</strong>
        {deploy.deployedAt && <span className="insight-note">{t('admin.deploy_at', { date: `${formatDate(deploy.deployedAt)} ${formatTime(deploy.deployedAt)}` })}</span>}
      </Card>
      <Card title={t('admin.availability')} status={availability.status} readAt={availability.readAt}>
        <Metric label={t('admin.last_24h')} value={percent(availability.last24h, t('admin.no_requests'))} />
        <Metric label={t('admin.last_30d')} value={percent(availability.last30d, t('admin.no_requests'))} />
      </Card>
      <Card title={t('admin.lambda')} status={lambda.status} readAt={lambda.readAt}>
        <Metric label={t('admin.invocations')} value={formatNumber(lambda.invocations ?? 0)} />
        <Metric label={t('admin.errors')} value={formatNumber(lambda.errors ?? 0)} />
        <Metric label={t('admin.avg_duration')} value={`${formatNumber(lambda.avgDurationMs ?? 0, { maximumFractionDigits: 1 })} ms`} />
        <Metric label={t('admin.cold_starts')} value={lambda.coldStarts === null ? t('admin.cold_starts_na') : formatNumber(lambda.coldStarts)} />
      </Card>
      <Card title={t('admin.cost')} status={cost.status} readAt={cost.readAt}>
        <strong className="admin-value">{usd(cost.spentUsd ?? 0)}</strong>
        <span className="insight-note">{t('admin.cost_of', { limit: usd(cost.limitUsd ?? 0) })}</span>
      </Card>
      <Card title={t('admin.access')} status={access.status} readAt={access.readAt} className="admin-card--wide">
        <Metric label={t('admin.total_logins')} value={formatNumber(access.totalLogins ?? 0)} />
        <Metric label={t('admin.total_people')} value={formatNumber(access.totalPeople ?? 0)} />
        {access.since && <span className="insight-note">{t('admin.since', { date: formatDate(access.since) })}</span>}
        <h3 className="admin-subtitle">{t('admin.last_14_days')}</h3>
        <ul className="list admin-days">
          {(access.days ?? []).map((day) => (
            <li key={day.date} className="admin-day"><span>{formatDate(day.date)}</span><span>{t('admin.day_row', { logins: day.logins, people: day.people })}</span></li>
          ))}
        </ul>
      </Card>
    </div>
  )
}

/** Feature 052: painel só de leitura. O backend responde 404 a quem não é admin. */
export function AdminPage({ headingLevel = 1 }: { headingLevel?: 1 | 2 } = {}) {
  const { t } = useI18n()
  const Heading = headingLevel === 2 ? 'h2' : 'h1'
  const [overview, setOverview] = useState<AdminOverview | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const load = useCallback(() => {
    setLoading(true)
    setError(null)
    void getAdminOverview().then((result) => {
      if (result.ok) setOverview(result.overview)
      else setError(result.message)
      setLoading(false)
    })
  }, [])

  useEffect(() => { load() }, [load])
  useLanguageChange(() => { if (error) load() })

  return (
    <>
      <div className="page-heading">
        <div><Heading><span className="page-emoji" aria-hidden="true">🛠️</span>{t('admin.title')}</Heading></div>
      </div>
      {loading ? <Message>{t('admin.loading')}</Message> : error ? (
        <>
          <Message tone="error">{error}</Message>
          <Button type="button" variant="secondary" onClick={load}>{t('admin.try_again')}</Button>
        </>
      ) : overview && <Blocks overview={overview} />}
    </>
  )
}
