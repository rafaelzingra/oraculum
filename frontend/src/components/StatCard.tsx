import type { MouseEvent, ReactNode } from 'react'
import type { PastelTone } from './avatars'

type StatCardProps = {
  emoji: string
  tone: PastelTone
  title: string
  hash: string
  onNavigate: (event: MouseEvent<HTMLAnchorElement>, hash: string) => void
  /** Número grande; ausente enquanto carrega ou em erro. */
  value?: string
  note?: string
  /** Status (carregando) ou erro com "Tentar de novo", abaixo do título. */
  children?: ReactNode
}

/** Cartão colorido do Dashboard: emoji decorativo, título, número grande e linha curta. */
export function StatCard({ emoji, tone, title, hash, onNavigate, value, note, children }: StatCardProps) {
  return (
    <section className={`stat-card pastel pastel--${tone}`}>
      <a className="stat-link" href={hash} onClick={(event) => onNavigate(event, hash)}>
        <span className="stat-head">
          <span className="stat-emoji" aria-hidden="true">{emoji}</span>
          <span className="stat-title">{title}</span>
        </span>
        {value !== undefined && <strong className="stat-value">{value}</strong>}
        {note && <span className="stat-note">{note}</span>}
      </a>
      {children}
    </section>
  )
}
