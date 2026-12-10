import { useState } from 'react'
import { ProductCatalog } from '../components/ProductCatalog'
import { ShoppingList } from '../components/ShoppingList'
import { PurchaseRegistration } from '../components/PurchaseRegistration'
import type { Product } from '../types/product'

type ShoppingPageProps = {
  familyId: string
  products: Product[]
  onProductsChange: (products: Product[]) => void
}

export function ShoppingPage({ familyId, products, onProductsChange }: ShoppingPageProps) {
  const [catalogState, setCatalogState] = useState<{ loading: boolean; error: string | null }>({ loading: true, error: null })
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Shopping</h1>
          <p className="subtitle">Manage your family's product catalog and shopping list.</p>
        </div>
      </div>
      <ProductCatalog key={familyId} onProductsChange={onProductsChange} onLoadStateChange={setCatalogState} />
      <ShoppingList key={`shopping-list-${familyId}`} products={products} />
      <PurchaseRegistration key={`purchases-${familyId}`} catalogProducts={products} catalogState={catalogState} />
    </>
  )
}
