import { useEffect, useRef, type ReactNode } from 'react'
import { Button } from './Visual'
import { useI18n } from '../i18n/I18nContext'

type ProductActionsProps = {
  id: string
  name: string
  children: ReactNode
  /** Fecha o painel; quem chama devolve o foco ao cartão. */
  onClose: () => void
}

/** Painel de ações do produto aberto abaixo da grade (Feature 042). Esc ou "Close" fecham. */
export function ProductActions({ id, name, children, onClose }: ProductActionsProps) {
  const { t } = useI18n()
  const heading = useRef<HTMLHeadingElement>(null)
  const panel = useRef<HTMLElement>(null)

  useEffect(() => {
    heading.current?.focus()
    panel.current?.scrollIntoView?.({ block: 'nearest' })
  }, [])

  return (
    <section ref={panel} id={id} className="product-actions" role="dialog" aria-label={t('catalog.actions_for', { name })}
      onKeyDown={(event) => { if (event.key === 'Escape') { event.stopPropagation(); onClose() } }}>
      <h3 tabIndex={-1} ref={heading}>{name}</h3>
      {children}
      <div className="item-actions">
        <Button type="button" variant="secondary" onClick={onClose}>{t('catalog.close')}</Button>
      </div>
    </section>
  )
}
