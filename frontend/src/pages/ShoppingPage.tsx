import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ShoppingList } from '../components/ShoppingList'
import { ShoppingMenu } from '../components/ShoppingMenu'
import { PurchaseRegistration } from '../components/PurchaseRegistration'
import { listProducts } from '../services/product'
import { readOffline, saveProducts } from '../services/offlineStore'
import { EmptyState } from '../components/Visual'
import { shoppingRoute, type ShoppingSection } from '../shoppingRoute'
import type { Product } from '../types/product'
import { useI18n } from '../i18n/I18nContext'
import { useLanguageChange } from '../i18n/useLanguageChange'
import { translate } from '../i18n/translate'

type ShoppingPageProps = {
  familyId: string
  products: Product[]
  onProductsChange: (products: Product[]) => void
  /** Modo sem sinal (Feature 077): só a lista funciona; o catálogo vem do que ficou guardado. */
  offline?: boolean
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

export function ShoppingPage({ familyId, products, onProductsChange, offline = false }: ShoppingPageProps) {
  const { t } = useI18n()
  const [section, setSection] = useState<ShoppingSection>(() => shoppingRoute(window.location.hash) ?? 'menu')
  const [catalogState, setCatalogState] = useState<{ loading: boolean; error: string | null; expired?: boolean }>({ loading: true, error: null })
  const initialRequest = useRef<ReturnType<typeof listProducts> | null>(null)

  useEffect(() => {
    function update() { setSection(shoppingRoute(window.location.hash) ?? 'menu') }
    window.addEventListener('hashchange', update)
    return () => window.removeEventListener('hashchange', update)
  }, [])

  // O catálogo é carregado uma vez para qualquer seção (Grill Q6).
  useEffect(() => {
    let active = true
    if (offline) {
      setCatalogState({ loading: false, error: null })
      return
    }
    if (!initialRequest.current) initialRequest.current = listProducts()
    void initialRequest.current.then((result) => {
      if (!active) return
      if (result.ok) {
        onProductsChange(result.products)
        saveProducts(result.products)
      } else {
        // Sem sinal ou com o servidor lento, a lista ainda deixa adicionar produtos do catálogo guardado.
        const stored = readOffline()
        if (stored && stored.familyId === familyId && stored.products.length > 0) onProductsChange(stored.products)
      }
      setCatalogState({ loading: false, error: result.ok ? null : result.message, expired: !result.ok && result.authExpired === true })
    })
    return () => { active = false }
  }, [onProductsChange, offline, familyId])

  // Troca de idioma: o erro do catálogo em estado volta no idioma antigo; relê.
  useLanguageChange(() => {
    if (catalogState.error) void reloadCatalog()
  })

  /** Produtos criados pela importação de cupom: recarrega o catálogo do servidor. */
  async function reloadCatalog() {
    const result = await listProducts()
    if (result.ok) {
      onProductsChange(result.products)
      saveProducts(result.products)
      setCatalogState({ loading: false, error: null })
    } else {
      setCatalogState({ loading: false, error: translate(result.authExpired ? 'app.state_unknown_sign_in' : 'app.state_unknown'), expired: result.authExpired === true })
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
      {offline && section !== 'list' && <EmptyState>{t('offline.needs_internet')}</EmptyState>}
      {!offline && section === 'menu' && <ShoppingMenu />}
      {section === 'list' && <SectionShell section={section}><ShoppingList key={`shopping-list-${familyId}`} products={products} familyId={familyId}
        onProductsChange={(next) => { onProductsChange(next); saveProducts(next) }} /></SectionShell>}
      {!offline && (section === 'receipt' || section === 'manual' || section === 'history') && (
        <SectionShell section={section}>
          <PurchaseRegistration key={`purchases-${familyId}-${section}`} section={section} catalogProducts={products} catalogState={catalogState}
            onCatalogChanged={() => void reloadCatalog()}
            onProductCreated={(product) => {
              const next = [...products.filter((entry) => entry.id !== product.id), product]
              onProductsChange(next)
              saveProducts(next)
            }}
            onCatalogRetry={() => { setCatalogState({ loading: true, error: null }); void reloadCatalog() }} />
        </SectionShell>
      )}
      {!offline && (section === 'menu' || section === 'history') && (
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
