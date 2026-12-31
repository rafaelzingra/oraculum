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
  /** Valor total da nota (Feature 089); o gasto usa este valor, não a soma dos itens. */
  receiptTotal?: string
  items: ImportedPurchaseItemInput[]
}
export type PurchaseItem = { product: Product; quantity: string; unitPrice: string }
/**
 * {@code itemCount} e {@code total} vêm do backend (Features 020 e 089): o total é o da nota, se guardado, ou a soma
 * dos itens. {@code undetailed} é o total menos os itens (com sinal; "0.00" sem total da nota).
 */
export type Purchase = {
  id: string
  date: string
  store: Store
  items: PurchaseItem[]
  itemCount: number
  total: string
  receiptTotal: string | null
  undetailed: string
}
