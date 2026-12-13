import { isShoppingListItem, isShoppingSuggestion, type ShoppingListItem, type ShoppingListStatus, type ShoppingSuggestion } from '../types/shoppingList'
import { mutate } from './mutation'

export async function listShoppingList(): Promise<
  { ok: true; items: ShoppingListItem[] } | { ok: false; message: string; authExpired?: boolean }
> {
  try {
    const response = await fetch('/families/me/shopping-list')
    if (response.status === 401 || response.status === 403) {
      return { ok: false, message: 'Please sign in again.', authExpired: true }
    }
    if (!response.ok) return { ok: false, message: 'Could not load the shopping list.' }
    const items: unknown = await response.json()
    if (Array.isArray(items) && items.every(isShoppingListItem)) return { ok: true, items }
    return { ok: false, message: 'Invalid shopping list response.' }
  } catch {
    return { ok: false, message: 'Could not load the shopping list.' }
  }
}

export function addShoppingListItem(productId: string) {
  return mutate('/families/me/shopping-list/items', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ productId }),
  }, (value): value is ShoppingListItem => isShoppingListItem(value) && value.productId === productId,
  'Item is on the shopping list.')
}

export function updateShoppingListItemStatus(itemId: string, status: ShoppingListStatus) {
  return mutate(`/families/me/shopping-list/items/${itemId}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  }, (value): value is ShoppingListItem => isShoppingListItem(value) && value.id === itemId
    && value.status === status, 'Shopping list status updated.')
}

export function updateShoppingListItemFixed(itemId: string, fixed: boolean) {
  return mutate(`/families/me/shopping-list/items/${itemId}/fixed`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fixed }),
  }, (value): value is ShoppingListItem => isShoppingListItem(value) && value.id === itemId
    && value.fixed === fixed, fixed ? 'Item marked as fixed.' : 'Fixed mark removed.')
}

export function removeShoppingListItem(itemId: string) {
  return mutate(`/families/me/shopping-list/items/${itemId}`, {
    method: 'DELETE',
  }, (value): value is { id: string; deleted: true } => typeof value === 'object' && value !== null
    && 'id' in value && value.id === itemId && 'deleted' in value && value.deleted === true,
  'Item removed from the shopping list.')
}

/** Finaliza a compra sem registrá-la (Feature 025, Grill Q1): devolve a lista depois do ciclo. */
export function finishShopping() {
  return mutate('/families/me/shopping-list/finish', { method: 'POST' },
    (value): value is ShoppingListItem[] => Array.isArray(value) && value.every(isShoppingListItem)
      && value.every((item) => item.fixed && item.status === 'necessary'),
    'Shopping finished. Fixed items are needed again.')
}

export async function fetchSuggestions(): Promise<
  { ok: true; suggestions: ShoppingSuggestion[] } | { ok: false; message: string }
> {
  try {
    const response = await fetch('/families/me/shopping-list/suggestions')
    if (!response.ok) return { ok: false, message: 'Could not load suggestions.' }
    const suggestions: unknown = await response.json()
    if (Array.isArray(suggestions) && suggestions.every(isShoppingSuggestion)) return { ok: true, suggestions }
    return { ok: false, message: 'Could not load suggestions.' }
  } catch {
    return { ok: false, message: 'Could not load suggestions.' }
  }
}

/** "Remove" de uma sugestão (Feature 027): a dispensa vale até a próxima compra do produto. */
export function dismissSuggestion(productId: string) {
  return mutate(`/families/me/shopping-list/suggestions/${productId}/dismissal`, { method: 'PUT' },
    (value): value is undefined => value === undefined, 'Suggestion removed.', 204)
}
