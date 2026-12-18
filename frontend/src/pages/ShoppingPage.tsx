import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ProductCatalog } from '../components/ProductCatalog'
import { ShoppingList } from '../components/ShoppingList'
import { ShoppingMenu } from '../components/ShoppingMenu'
import { PurchaseRegistration } from '../components/PurchaseRegistration'
import { listProducts } from '../services/product'
import { shoppingRoute, type ShoppingSection } from '../shoppingRoute'
import type { Product } from '../types/product'
import { useI18n } from '../i18n/I18nContext'
import { useLanguageChange } from '../i18n/useLanguageChange'
import { translate } from '../i18n/translate'

type ShoppingPageProps = {
  familyId: string
  products: Product[]
  onProductsChange: (products: Product[]) => void
}

/** Cabeçalho comum das seções (Feature 038): link de volta ao menu; o título da seção recebe o foco ao abrir (Grill Q9). */
function SectionShell({ section, children }: { section: ShoppingSection; children: ReactNode }) {
  const { t } = useI18n()
  const container = useRef<HTMLDivElement>(null)

  useEffect(() => {
    window.scrollTo(0, 0)
    const root = container.current
    if (!root) return
    let focused: HTMLElement | null = null
    const focusTitle = () => {
      const title = root.querySelector<HTMLElement>('h2')
      if (!title) return
      title.tabIndex = -1
      title.focus({ preventScroll: true })
      focused = title
    }
    focusTitle()
    // O título pode aparecer ou ser trocado depois da carga (cupom e compra manual esperam mercados e catálogo):
    // o foco acompanha o título que fica na tela enquanto o usuário não o mover.
    const observer = new MutationObserver(() => {
      if (!focused || (!focused.isConnected && document.activeElement === document.body)) focusTitle()
    })
    observer.observe(root, { childList: true, subtree: true })
    return () => observer.disconnect()
  }, [section])

  return (
    <div ref={container}>
      <a className="section-back" href="#shopping-list">{t('shopping_page.back')}</a>
      {children}
    </div>
  )
}

export function ShoppingPage({ familyId, products, onProductsChange }: ShoppingPageProps) {
  const { t } = useI18n()
  const [section, setSection] = useState<ShoppingSection>(() => shoppingRoute(window.location.hash) ?? 'menu')
  const [catalogState, setCatalogState] = useState<{ loading: boolean; error: string | null }>({ loading: true, error: null })
  const initialRequest = useRef<ReturnType<typeof listProducts> | null>(null)

  useEffect(() => {
    function update() { setSection(shoppingRoute(window.location.hash) ?? 'menu') }
    window.addEventListener('hashchange', update)
    return () => window.removeEventListener('hashchange', update)
  }, [])

  // O catálogo é carregado uma vez para qualquer seção (Grill Q6).
  useEffect(() => {
    let active = true
    if (!initialRequest.current) initialRequest.current = listProducts()
    void initialRequest.current.then((result) => {
      if (!active) return
      if (result.ok) onProductsChange(result.products)
      setCatalogState({ loading: false, error: result.ok ? null : result.message })
    })
    return () => { active = false }
  }, [onProductsChange])

  // Troca de idioma: o erro do catálogo em estado volta no idioma antigo; relê.
  useLanguageChange(() => {
    if (catalogState.error) void reloadCatalog()
  })

  /** Produtos criados pela importação de cupom: recarrega o catálogo do servidor. */
  async function reloadCatalog() {
    const result = await listProducts()
    if (result.ok) {
      onProductsChange(result.products)
      setCatalogState({ loading: false, error: null })
    } else {
      setCatalogState({ loading: false, error: translate(result.authExpired ? 'app.state_unknown_sign_in' : 'app.state_unknown') })
    }
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <h1><span className="page-emoji" aria-hidden="true">🛒</span>{t('shopping_page.title')}</h1>
          {section === 'menu' && <p className="subtitle">{t('shopping_page.menu_subtitle')}</p>}
        </div>
      </div>
      {section === 'menu' && <ShoppingMenu />}
      {section === 'list' && <SectionShell section={section}><ShoppingList key={`shopping-list-${familyId}`} products={products} /></SectionShell>}
      {section === 'products' && (
        <SectionShell section={section}>
          <ProductCatalog key={`products-${familyId}`} products={products} loading={catalogState.loading} loadError={catalogState.error}
            onProductsChange={onProductsChange}
            onLoadStateChange={(state) => setCatalogState({ loading: state.loading, error: state.error })} />
        </SectionShell>
      )}
      {(section === 'receipt' || section === 'manual' || section === 'history') && (
        <SectionShell section={section}>
          <PurchaseRegistration key={`purchases-${familyId}-${section}`} section={section} catalogProducts={products} catalogState={catalogState}
            onCatalogChanged={() => void reloadCatalog()} />
        </SectionShell>
      )}
      {section !== 'receipt' && (
        <a className="button button--primary receipt-fab" href="#shopping-list/receipt">
          <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
            strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" />
            <rect x="3" y="14" width="7" height="7" rx="1" /><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3" />
          </svg>
          {t('shopping_page.receipt')}
        </a>
      )}
    </>
  )
}
