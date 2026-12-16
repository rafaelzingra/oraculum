import { categoryEmoji } from '../types/product'

type ProductThumbProps = { category: string; size?: 'small' | 'large' }

/** Miniatura (40 px, ou a largura do cartão em `large`): o ícone da categoria do produto. */
export function ProductThumb({ category, size = 'small' }: ProductThumbProps) {
  const sizeClass = size === 'large' ? ' product-thumb--large' : ''
  return <span className={`product-thumb product-thumb--icon${sizeClass}`} aria-hidden="true">{categoryEmoji(category)}</span>
}
