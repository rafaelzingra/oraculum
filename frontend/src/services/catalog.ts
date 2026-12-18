import { translate } from '../i18n/translate'

/** Resultado de editar ou excluir produto e mercado (Feature 019, Solutions, Contrato da API). */
export type CatalogResult<T> =
  | { outcome: 'success'; value: T }
  | { outcome: 'rejected'; message: string }
  | { outcome: 'missing' }
  | { outcome: 'unknown'; authExpired: boolean }

const record = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null

/** Onde o item está em uso, na língua da tela (Solutions, Exclusão). */
export function usageMessage(usage: Record<string, unknown>): string {
  const places: string[] = []
  const purchases = typeof usage.purchases === 'number' ? usage.purchases : 0
  if (purchases > 0) places.push(purchases === 1 ? translate('usage.purchase_one') : translate('usage.purchase_other', { count: purchases }))
  if (usage.shoppingList === true) places.push(translate('usage.shopping_list'))
  const where = places.length > 1
    ? `${places.slice(0, -1).join(', ')} ${translate('usage.and')} ${places[places.length - 1]}`
    : places[0] ?? translate('usage.other')
  return translate('usage.message', { where })
}

export async function catalogMutation<T>(
  url: string,
  init: RequestInit,
  isValue: (value: unknown) => value is T,
): Promise<CatalogResult<T>> {
  try {
    const response = await fetch(url, init)
    if (response.status === 401 || response.status === 403) return { outcome: 'unknown', authExpired: true }
    const body: unknown = response.status === 204 ? undefined : await response.json()
    if (response.ok) {
      if (isValue(body)) return { outcome: 'success', value: body }
      return { outcome: 'unknown', authExpired: false }
    }
    if (!record(body)) return { outcome: 'unknown', authExpired: false }
    if (response.status === 404 && body.code === 'NOT_FOUND') return { outcome: 'missing' }
    if (response.status === 409 && body.code === 'IN_USE' && record(body.usage)) {
      return { outcome: 'rejected', message: usageMessage(body.usage) }
    }
    if ((response.status === 400 || response.status === 409) && body.code === 'MUTATION_REJECTED' && typeof body.error === 'string') {
      return { outcome: 'rejected', message: body.error }
    }
  } catch {
    // Sem resposta confiável: a tela recarrega a lista em vez de supor o resultado (FR-010).
  }
  return { outcome: 'unknown', authExpired: false }
}
