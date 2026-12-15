import { useState } from 'react'
import { categoryEmoji } from '../types/product'
import { useI18n } from '../i18n/I18nContext'

type ProductThumbProps = { category: string; photoUrl?: string | null; size?: 'small' | 'large' }

/** Miniatura (40 px, ou a largura do cartão em `large`): a foto do produto ou, sem foto ou se ela falhar ao carregar, o ícone da categoria. */
export function ProductThumb({ category, photoUrl, size = 'small' }: ProductThumbProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const large = size === 'large'
  const sizeClass = large ? ' product-thumb--large' : ''
  if (photoUrl && failedUrl !== photoUrl) {
    return <img className={`product-thumb${sizeClass}`} src={photoUrl} alt="" width={large ? undefined : 40} height={large ? undefined : 40} loading="lazy"
      referrerPolicy="no-referrer" onError={() => setFailedUrl(photoUrl)} />
  }
  return <span className={`product-thumb product-thumb--icon${sizeClass}`} aria-hidden="true">{categoryEmoji(category)}</span>
}

/** Crédito exigido pelo Pixabay; aparece quando alguma foto ou resultado de busca está na tela. */
export function PhotoCredit({ visible }: { visible: boolean }) {
  const { t } = useI18n()
  if (!visible) return null
  return (
    <p className="photo-credit">
      {t('photo.credit')} <a href="https://pixabay.com" target="_blank" rel="noopener noreferrer">Pixabay</a>
    </p>
  )
}
