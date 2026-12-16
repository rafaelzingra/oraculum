import { isProductUnit, type ProductUnit } from './product'

export const shoppingListStatuses = ['necessary', 'completed'] as const
export type ShoppingListStatus = typeof shoppingListStatuses[number]

export type ShoppingListItem = {
  id: string
  productId: string
  name: string
  category: string
  unit: ProductUnit
  status: ShoppingListStatus
  fixed: boolean
  photoUrl?: string | null
  photoPending?: boolean
  /** Feature 047: autor e data; ausentes ou nulos em itens anteriores à V16. */
  addedAt?: string | null
  addedByMe?: boolean
  addedByEmail?: string | null
}

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function isShoppingListStatus(value: unknown): value is ShoppingListStatus {
  return shoppingListStatuses.some((status) => status === value)
}

export function isShoppingListItem(value: unknown): value is ShoppingListItem {
  return typeof value === 'object' && value !== null
    && 'id' in value && typeof value.id === 'string' && uuidPattern.test(value.id)
    && 'productId' in value && typeof value.productId === 'string' && uuidPattern.test(value.productId)
    && 'name' in value && typeof value.name === 'string'
    && 'category' in value && typeof value.category === 'string'
    && 'unit' in value && typeof value.unit === 'string' && isProductUnit(value.unit)
    && 'status' in value && isShoppingListStatus(value.status)
    && 'fixed' in value && typeof value.fixed === 'boolean'
}

export const suggestionReasons = ['running_low', 'out_of_stock'] as const
export type SuggestionReason = typeof suggestionReasons[number]

/** Sugestão derivada da despensa (Feature 027); ainda não é item da lista. */
export type ShoppingSuggestion = {
  productId: string
  name: string
  category: string
  unit: ProductUnit
  reason: SuggestionReason
}

export function isShoppingSuggestion(value: unknown): value is ShoppingSuggestion {
  return typeof value === 'object' && value !== null
    && 'productId' in value && typeof value.productId === 'string' && uuidPattern.test(value.productId)
    && 'name' in value && typeof value.name === 'string'
    && 'category' in value && typeof value.category === 'string'
    && 'unit' in value && typeof value.unit === 'string' && isProductUnit(value.unit)
    && 'reason' in value && suggestionReasons.some((reason) => reason === value.reason)
}
