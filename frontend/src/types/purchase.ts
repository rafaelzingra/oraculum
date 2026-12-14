import type { Product, ProductUnit } from './product'
import type { Store } from './store'

export type PurchaseItemInput = { productId: string; quantity: string; unitPrice: string }
export type PurchaseInput = { date: string; storeId: string; items: PurchaseItemInput[] }
export type NewProductInput = { key: string; name: string; category: string; unit: ProductUnit }
export type ImportedPurchaseItemInput = {
  productId?: string
  newProductKey?: string
  quantity: string
  unitPrice: string
  receiptDescription?: string
  receiptGtin?: string
}
export type ImportedPurchaseInput = {
  date: string
  storeId?: string
  newStore?: { name: string }
  newProducts?: NewProductInput[]
  accessKey: string
  items: ImportedPurchaseItemInput[]
}
export type PurchaseItem = { product: Product; quantity: string; unitPrice: string }
/** {@code itemCount} e {@code total} vêm do backend, derivados dos itens (Feature 020). */
export type Purchase = { id: string; date: string; store: Store; items: PurchaseItem[]; itemCount: number; total: string }
