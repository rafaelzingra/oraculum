import type { ReactNode } from 'react'
import { useI18n } from '../i18n/I18nContext'
import type { TranslationKey } from '../i18n/translate'

const tiles: { href: string; label: TranslationKey; icon: ReactNode }[] = [
  { href: '#shopping-list/list', label: 'menu.list', icon: <><path d="M9 6h11M9 12h11M9 18h11" /><path d="m3.5 6 1 1 2-2M3.5 12l1 1 2-2M3.5 18l1 1 2-2" /></> },
  { href: '#shopping-list/receipt', label: 'menu.receipt', icon: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3" /></> },
  { href: '#shopping-list/products', label: 'menu.products', icon: <><path d="m3 7 9-4 9 4-9 4z" /><path d="M3 7v10l9 4 9-4V7M12 11v10" /></> },
  { href: '#shopping-list/manual', label: 'menu.manual', icon: <><path d="M4 20h4L19 9l-4-4L4 16z" /><path d="m13.5 6.5 4 4" /></> },
  { href: '#shopping-list/history', label: 'menu.history', icon: <><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5M12 7v5l3 2" /></> },
]

/** Feature 038: menu em grade de Shopping, um link por seção. */
export function ShoppingMenu() {
  const { t } = useI18n()
  return (
    <nav aria-label={t('menu.sections')}>
      <ul className="shopping-menu">
        {tiles.map((tile) => (
          <li key={tile.href}>
            <a className="shopping-menu__tile" href={tile.href}>
              <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
                strokeLinecap="round" strokeLinejoin="round">{tile.icon}</svg>
              <span>{t(tile.label)}</span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}
