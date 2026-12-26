import type { ShoppingListItem } from '../types/shoppingList'

const fields = ['id', 'productId', 'name', 'category', 'unit', 'status', 'fixed', 'addedAt', 'addedByMe', 'addedByEmail'] as const

function sameItem(left: ShoppingListItem, right: ShoppingListItem) {
  return fields.every((field) => left[field] === right[field])
}

/**
 * Feature 076: aplica a lista do servidor sem mexer na posição de quem continua.
 * Tudo igual devolve `current` (mesma referência); itens que ficam mantêm a posição, removidos saem e novos entram no fim.
 */
export function mergeItems(current: ShoppingListItem[], incoming: ShoppingListItem[]): ShoppingListItem[] {
  const byId = new Map(incoming.map((item) => [item.id, item]))
  const kept: ShoppingListItem[] = []
  for (const item of current) {
    const next = byId.get(item.id)
    if (next) kept.push(sameItem(item, next) ? item : next)
  }
  const known = new Set(current.map((item) => item.id))
  const merged = [...kept, ...incoming.filter((item) => !known.has(item.id))]
  const unchanged = merged.length === current.length && merged.every((item, index) => item === current[index])
  return unchanged ? current : merged
}
