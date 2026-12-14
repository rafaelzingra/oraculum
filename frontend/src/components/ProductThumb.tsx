import { useState } from 'react'
import { categoryEmoji } from '../types/product'

type ProductThumbProps = { category: string; photoUrl?: string | null }

/** Miniatura de 40 px: a foto do produto ou, sem foto ou se ela falhar ao carregar, o ícone da categoria. */
export function ProductThumb({ category, photoUrl }: ProductThumbProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  if (photoUrl && failedUrl !== photoUrl) {
    return <img className="product-thumb" src={photoUrl} alt="" width={40} height={40} loading="lazy"
      referrerPolicy="no-referrer" onError={() => setFailedUrl(photoUrl)} />
  }
  return <span className="product-thumb product-thumb--icon" aria-hidden="true">{categoryEmoji(category)}</span>
}

/** Crédito exigido pelo Pexels; só aparece quando alguma foto está na tela. */
export function PhotoCredit({ visible }: { visible: boolean }) {
  if (!visible) return null
  return (
    <p className="photo-credit">
      Photos: <a href="https://www.pexels.com" target="_blank" rel="noopener noreferrer">Pexels</a>
    </p>
  )
}
