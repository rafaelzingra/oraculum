import type { ReactNode } from 'react'
import { ProductThumb } from './ProductThumb'

type ProductCardProps = {
  id?: string
  name: string
  category: string
  badge?: ReactNode
  label: string
  expanded: boolean
  /** ID do painel de ações, para `aria-controls` quando aberto. */
  controls?: string
  onSelect: () => void
}

/** Cartão da grade de produtos (Feature 042): ícone pequeno à esquerda, nome e, opcionalmente, um selo; o toque abre o painel de ações. */
export function ProductCard({ id, name, category, badge, label, expanded, controls, onSelect }: ProductCardProps) {
  return (
    <button type="button" id={id} className="product-card" aria-label={label} aria-haspopup="dialog" aria-expanded={expanded}
      aria-controls={expanded ? controls : undefined}
      onClick={onSelect}>
      <ProductThumb category={category} />
      <span className="product-card-text">
        <span className="product-card-name">{name}</span>
        {badge}
      </span>
    </button>
  )
}
