import { isShoppingListItem, isShoppingSuggestion, type ShoppingListItem, type ShoppingListStatus, type ShoppingSuggestion } from '../types/shoppingList'
import { mutate } from './mutation'
import { translate } from '../i18n/translate'

/** Cabeçalho de "geração da lista" (Feature 077): muda quando a compra é finalizada. */
export const SHOPPING_CYCLE_HEADER = 'X-Shopping-Cycle'
/** Limite de cada chamada da lista e do envio da fila: além disso vale "sem sinal" (R2). */
export const SHOPPING_TIMEOUT_MS = 8000

export type ShoppingListResult =
  | { ok: true; items: ShoppingListItem[]; cycle: string | null }
  | { ok: false; message: string; authExpired?: boolean; unreachable?: boolean }

export async function listShoppingList(signal?: AbortSignal): Promise<ShoppingListResult> {
  try {
    const limit = AbortSignal.timeout(SHOPPING_TIMEOUT_MS)
    const response = await fetch('/families/me/shopping-list', { signal: signal ? AbortSignal.any([signal, limit]) : limit })
    if (response.status === 401 || response.status === 403) {
      return { ok: false, message: translate('family.please_sign_in'), authExpired: true }
    }
    if (!response.ok) return { ok: false, message: translate('shopping.svc_load_failed') }
    const items: unknown = await response.json()
    if (Array.isArray(items) && items.every(isShoppingListItem)) {
      return { ok: true, items, cycle: response.headers.get(SHOPPING_CYCLE_HEADER) }
    }
    return { ok: false, message: translate('shopping.svc_invalid') }
  } catch {
    // Rede fora ou sem resposta no limite: a tela trata como "sem sinal".
    return { ok: false, message: translate('shopping.svc_load_failed'), unreachable: true }
  }
}

export function addShoppingListItem(productId: string, timeoutMs?: number) {
  return mutate('/families/me/shopping-list/items', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ productId }),
  }, (value): value is ShoppingListItem => isShoppingListItem(value) && value.productId === productId,
  translate('shopping.svc_added'), undefined, timeoutMs)
}

/** `cycle`: geração em que a pessoa marcou; se a lista já mudou de geração o servidor responde 409 e nada é alterado. */
export function updateShoppingListItemStatus(itemId: string, status: ShoppingListStatus, cycle?: string | null, timeoutMs?: number) {
  return mutate(`/families/me/shopping-list/items/${itemId}/status`, {
    method: 'PATCH',
    headers: cycle == null ? { 'Content-Type': 'application/json' }
      : { 'Content-Type': 'application/json', [SHOPPING_CYCLE_HEADER]: cycle },
    body: JSON.stringify({ status }),
  }, (value): value is ShoppingListItem => isShoppingListItem(value) && value.id === itemId
    && value.status === status, translate('shopping.svc_status'), undefined, timeoutMs)
}

export function updateShoppingListItemFixed(itemId: string, fixed: boolean) {
  return mutate(`/families/me/shopping-list/items/${itemId}/fixed`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fixed }),
  }, (value): value is ShoppingListItem => isShoppingListItem(value) && value.id === itemId
    && value.fixed === fixed, translate(fixed ? 'shopping.svc_fixed' : 'shopping.svc_unfixed'), undefined, SHOPPING_TIMEOUT_MS)
}

export function removeShoppingListItem(itemId: string) {
  return mutate(`/families/me/shopping-list/items/${itemId}`, {
    method: 'DELETE',
  }, (value): value is { id: string; deleted: true } => typeof value === 'object' && value !== null
    && 'id' in value && value.id === itemId && 'deleted' in value && value.deleted === true,
  translate('shopping.svc_removed'), undefined, SHOPPING_TIMEOUT_MS)
}

/** Finaliza a compra sem registrá-la (Feature 025, Grill Q1): devolve a lista depois do ciclo. */
export function finishShopping() {
  return mutate('/families/me/shopping-list/finish', { method: 'POST' },
    (value): value is ShoppingListItem[] => Array.isArray(value) && value.every(isShoppingListItem)
      && value.every((item) => item.fixed && item.status === 'necessary'),
    translate('shopping.svc_finished'), undefined, SHOPPING_TIMEOUT_MS)
}

export async function fetchSuggestions(timeoutMs?: number): Promise<
  { ok: true; suggestions: ShoppingSuggestion[] } | { ok: false; message: string }
> {
  try {
    const response = await fetch('/families/me/shopping-list/suggestions',
      timeoutMs === undefined ? undefined : { signal: AbortSignal.timeout(timeoutMs) })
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
    (value): value is undefined => value === undefined, translate('shopping.svc_suggestion_removed'), 204, SHOPPING_TIMEOUT_MS)
}
