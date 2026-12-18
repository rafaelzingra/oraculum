import { categoryEmoji, type ProductCategory } from '../types/product'

import type { PastelTone } from './avatars'

type ProductThumbProps = { category: string; size?: 'small' | 'large' }

/** Fundo pastel de cada categoria (Feature 053, Q9); o emoji vem de `categoryEmoji`. */
export const categoryTones: Record<ProductCategory, PastelTone> = {
  produce: 'mint',
  meat_seafood: 'pink',
  dairy_eggs_deli: 'yellow',
  bakery: 'peach',
  pantry_staples: 'yellow',
  beverages: 'blue',
  frozen: 'blue',
  snacks_sweets: 'pink',
  cleaning: 'mint',
  personal_care: 'lilac',
  baby: 'pink',
  pet: 'peach',
  other: 'lilac',
}

export function categoryTone(code: string): PastelTone {
  return categoryTones[code as ProductCategory] ?? categoryTones.other
}

/** Miniatura (40 px, ou a largura do cartão em `large`): o ícone da categoria do produto. */
export function ProductThumb({ category, size = 'small' }: ProductThumbProps) {
  const sizeClass = size === 'large' ? ' product-thumb--large' : ''
  return <span className={`product-thumb product-thumb--icon pastel pastel--${categoryTone(category)}${sizeClass}`} aria-hidden="true">{categoryEmoji(category)}</span>
}
