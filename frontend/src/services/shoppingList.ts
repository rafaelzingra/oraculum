import { isShoppingListItem, isShoppingSuggestion, type ShoppingListItem, type ShoppingListStatus, type ShoppingSuggestion } from '../types/shoppingList'
import { mutate } from './mutation'
import { translate } from '../i18n/translate'

export async function listShoppingList(signal?: AbortSignal): Promise<
  { ok: true; items: ShoppingListItem[] } | { ok: false; message: string; authExpired?: boolean }
> {
  try {
    const response = await fetch('/families/me/shopping-list', { signal })
    if (response.status === 401 || response.status === 403) {
      return { ok: false, message: translate('family.please_sign_in'), authExpired: true }
    }
    if (!response.ok) return { ok: false, message: translate('shopping.svc_load_failed') }
    const items: unknown = await response.json()
    if (Array.isArray(items) && items.every(isShoppingListItem)) return { ok: true, items }
    return { ok: false, message: translate('shopping.svc_invalid') }
  } catch {
    return { ok: false, message: translate('shopping.svc_load_failed') }
  }
}

export function addShoppingListItem(productId: string) {
  return mutate('/families/me/shopping-list/items', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ productId }),
  }, (value): value is ShoppingListItem => isShoppingListItem(value) && value.productId === productId,
  translate('shopping.svc_added'))
}

export function updateShoppingListItemStatus(itemId: string, status: ShoppingListStatus) {
  return mutate(`/families/me/shopping-list/items/${itemId}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  }, (value): value is ShoppingListItem => isShoppingListItem(value) && value.id === itemId
    && value.status === status, translate('shopping.svc_status'))
}

export function updateShoppingListItemFixed(itemId: string, fixed: boolean) {
  return mutate(`/families/me/shopping-list/items/${itemId}/fixed`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fixed }),
  }, (value): value is ShoppingListItem => isShoppingListItem(value) && value.id === itemId
    && value.fixed === fixed, translate(fixed ? 'shopping.svc_fixed' : 'shopping.svc_unfixed'))
}

export function removeShoppingListItem(itemId: string) {
  return mutate(`/families/me/shopping-list/items/${itemId}`, {
    method: 'DELETE',
  }, (value): value is { id: string; deleted: true } => typeof value === 'object' && value !== null
    && 'id' in value && value.id === itemId && 'deleted' in value && value.deleted === true,
  translate('shopping.svc_removed'))
}

/** Finaliza a compra sem registrá-la (Feature 025, Grill Q1): devolve a lista depois do ciclo. */
export function finishShopping() {
  return mutate('/families/me/shopping-list/finish', { method: 'POST' },
    (value): value is ShoppingListItem[] => Array.isArray(value) && value.every(isShoppingListItem)
      && value.every((item) => item.fixed && item.status === 'necessary'),
    translate('shopping.svc_finished'))
}

export async function fetchSuggestions(): Promise<
  { ok: true; suggestions: ShoppingSuggestion[] } | { ok: false; message: string }
> {
  try {
    const response = await fetch('/families/me/shopping-list/suggestions')
    if (!response.ok) return { ok: false, message: translate('shopping.svc_suggestions_failed') }
    const suggestions: unknown = await response.json()
    if (Array.isArray(suggestions) && suggestions.every(isShoppingSuggestion)) return { ok: true, suggestions }
    return { ok: false, message: translate('shopping.svc_suggestions_failed') }
  } catch {
    return { ok: false, message: translate('shopping.svc_suggestions_failed') }
  }
}

/** "Remove" de uma sugestão (Feature 027): a dispensa vale até a próxima compra do produto. */
export function dismissSuggestion(productId: string) {
  return mutate(`/families/me/shopping-list/suggestions/${productId}/dismissal`, { method: 'PUT' },
    (value): value is undefined => value === undefined, translate('shopping.svc_suggestion_removed'), 204)
}
