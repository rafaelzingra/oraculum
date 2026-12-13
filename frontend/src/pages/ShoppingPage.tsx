import { useState, type MouseEvent } from 'react'
import { ProductCatalog } from '../components/ProductCatalog'
import { ShoppingList } from '../components/ShoppingList'
import { PurchaseRegistration } from '../components/PurchaseRegistration'
import type { Product } from '../types/product'

type ShoppingPageProps = {
  familyId: string
  products: Product[]
  onProductsChange: (products: Product[]) => void
}

/**
 * Ação principal no celular (Feature 021, Grill Q4): leva à entrada do cupom da 017 e move o foco para o título dela.
 * Sem o painel (carregando ou com erro), segue o href, que não muda de tela.
 */
function openReceiptImport(event: MouseEvent<HTMLAnchorElement>) {
  const panel = document.getElementById('receipt-import')
  if (!panel) return
  event.preventDefault()
  panel.scrollIntoView({ block: 'start' })
  panel.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true })
}

export function ShoppingPage({ familyId, products, onProductsChange }: ShoppingPageProps) {
  const [catalogState, setCatalogState] = useState<{ loading: boolean; error: string | null }>({ loading: true, error: null })
  // Produtos criados na importação de cupom: remonta o catálogo para recarregá-lo do servidor.
  const [catalogVersion, setCatalogVersion] = useState(0)
  // Criar compra zera a lista (Feature 025): remonta a lista para recarregá-la do servidor.
  const [listVersion, setListVersion] = useState(0)
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Shopping</h1>
          <p className="subtitle">Manage your family's product catalog and shopping list.</p>
        </div>
      </div>
      <ProductCatalog key={`${familyId}-${catalogVersion}`} onProductsChange={onProductsChange} onLoadStateChange={setCatalogState} />
      <ShoppingList key={`shopping-list-${familyId}-${listVersion}`} products={products} />
      <PurchaseRegistration key={`purchases-${familyId}`} catalogProducts={products} catalogState={catalogState}
        onCatalogChanged={() => setCatalogVersion((version) => version + 1)}
        onListChanged={() => setListVersion((version) => version + 1)} />
      <a className="button button--primary receipt-fab" href="#receipt-import" onClick={openReceiptImport}>
        <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
          strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" />
          <rect x="3" y="14" width="7" height="7" rx="1" /><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3" />
        </svg>
        Read receipt
      </a>
    </>
  )
}
