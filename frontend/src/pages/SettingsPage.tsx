import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { useI18n } from '../i18n/I18nContext'
import { navigateHash } from '../shoppingRoute'
import { resolveSettingsTab, settingsHash, type SettingsTab } from '../services/settingsRoute'
import { AdminPage } from './AdminPage'
import { FamilyPage, type FamilyPageProps } from './FamilyPage'
import { StorePage } from './StorePage'
import { ProductsTab } from '../components/ProductsTab'
import type { Product } from '../types/product'

type SettingsPageProps = Omit<FamilyPageProps, 'headingLevel'> & {
  isAdmin: boolean
  products: Product[]
  onProductsChange: (products: Product[]) => void
}

export function SettingsPage({ isAdmin, products, onProductsChange, ...familyProps }: SettingsPageProps) {
  const { t } = useI18n()
  const { family, familyLoading, familyLoadError } = familyProps
  const hasFamily = Boolean(family)
  const [hash, setHash] = useState(() => window.location.hash)
  const tabRefs = useRef<Partial<Record<SettingsTab, HTMLButtonElement | null>>>({})

  useEffect(() => {
    function update() { setHash(window.location.hash) }
    window.addEventListener('hashchange', update)
    return () => window.removeEventListener('hashchange', update)
  }, [])

  const { tab, rewrite } = resolveSettingsTab({ hash, hasFamily, isAdmin, familyLoading, familyLoadError: Boolean(familyLoadError) })

  // Endereço antigo ou aba indisponível: troca pelo canônico sem empilhar histórico nem disparar hashchange.
  useEffect(() => {
    if (!rewrite) return
    const canonical = settingsHash(tab)
    if (window.location.hash !== canonical) {
      window.history.replaceState(window.history.state, '', `${window.location.pathname}${window.location.search}${canonical}`)
      setHash(canonical)
    }
  }, [rewrite, tab])

  const available: SettingsTab[] = ['family', ...(hasFamily ? ['products' as const, 'markets' as const] : []), ...(isAdmin ? ['infrastructure' as const] : [])]
  const labels: Record<SettingsTab, string> = {
    family: t('nav.family'),
    products: t('settings.tab_products'),
    markets: t('nav.markets'),
    infrastructure: t('settings.tab_infrastructure'),
  }

  // Aba atual à vista na faixa rolável (069): ao abrir e a cada troca.
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    tabRefs.current[tab]?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: reduced ? 'auto' : 'smooth' })
  }, [tab])

  function focusTab(next: SettingsTab) {
    window.requestAnimationFrame(() => tabRefs.current[next]?.focus({ preventScroll: true }))
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const index = available.indexOf(tab)
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault()
      const step = event.key === 'ArrowRight' ? 1 : -1
      const next = available[(index + step + available.length) % available.length]
      const canonical = settingsHash(next)
      window.history.replaceState(window.history.state, '', `${window.location.pathname}${window.location.search}${canonical}`)
      setHash(canonical)
      focusTab(next)
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault()
      const next = event.key === 'Home' ? available[0] : available[available.length - 1]
      navigateHash(settingsHash(next))
      setHash(settingsHash(next))
      focusTab(next)
    }
  }

  return (
    <>
      <div className="page-heading">
        <div><h1><span className="page-emoji" aria-hidden="true">⚙️</span>{t('settings.title')}</h1></div>
      </div>
      <div className="settings-tabs" role="tablist" aria-label={t('settings.tabs_label')} onKeyDown={onKeyDown}>
        {available.map((name) => (
          <button
            key={name}
            ref={(element) => { tabRefs.current[name] = element }}
            type="button"
            role="tab"
            id={`settings-tab-${name}`}
            aria-selected={tab === name}
            aria-controls={`settings-panel-${name}`}
            tabIndex={tab === name ? 0 : -1}
            className="settings-tab"
            onClick={() => {
              navigateHash(settingsHash(name))
              setHash(settingsHash(name))
            }}
          >{labels[name]}</button>
        ))}
      </div>
      <div className="settings-panel" role="tabpanel" id={`settings-panel-${tab}`} aria-labelledby={`settings-tab-${tab}`}>
        {tab === 'products' && family ? (
          <ProductsTab key={family.id} products={products} onProductsChange={onProductsChange} />
        ) : tab === 'markets' && family ? (
          <StorePage key={family.id} headingLevel={2} />
        ) : tab === 'infrastructure' && isAdmin ? (
          <AdminPage headingLevel={2} />
        ) : (
          <FamilyPage {...familyProps} headingLevel={2} />
        )}
      </div>
    </>
  )
}
