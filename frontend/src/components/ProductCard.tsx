import type { ReactNode } from 'react'
import { ProductThumb } from './ProductThumb'

type ProductCardProps = {
  id?: string
  name: string
  category: string
  photoUrl?: string | null
  badge?: ReactNode
  label: string
  expanded: boolean
  onSelect: () => void
}

/** Cartão da grade de produtos (Feature 042): foto grande, nome e, opcionalmente, um selo; o toque abre o painel de ações. */
export function ProductCard({ id, name, category, photoUrl, badge, label, expanded, onSelect }: ProductCardProps) {
  return (
    <button type="button" id={id} className="product-card" aria-label={label} aria-haspopup="dialog" aria-expanded={expanded}
      onClick={onSelect}>
      <ProductThumb category={category} photoUrl={photoUrl} size="large" />
      <span className="product-card-name">{name}</span>
      {badge}
    </button>
  )
}
