import type { Product } from './product'
import type { Store } from './store'

export type PurchaseItemInput = { productId: string; quantity: string; unitPrice: string }
export type PurchaseInput = { date: string; storeId: string; items: PurchaseItemInput[] }
export type PurchaseItem = { product: Product; quantity: string; unitPrice: string }
export type Purchase = { id: string; date: string; store: Store; items: PurchaseItem[] }
