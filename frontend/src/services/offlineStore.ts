import { isShoppingListItem, isShoppingListStatus, type ShoppingListItem, type ShoppingListStatus } from '../types/shoppingList'
import { isProductUnit, type Product } from '../types/product'

/** Feature 077: única chave do armazenamento local da lista de compras. */
export const OFFLINE_STORAGE_KEY = 'oraculum.offline.v1'

export type QueueEntry = {
  productId: string
  /** Ainda precisa ser criado no servidor. */
  add: boolean
  /** Id do servidor, se o item já existe lá. */
  itemId: string | null
  /** Id do item mostrado enquanto ele só existe no celular (`add`). */
  localId: string | null
  /** Estado final desejado. */
  status: ShoppingListStatus | null
  /** Geração da lista (X-Shopping-Cycle) em que a mudança foi feita. */
  cycle: string | null
}

export type OfflineData = {
  userId: string
  email: string
  familyId: string
  /** `null`: a lista ainda não foi guardada neste celular. */
  items: ShoppingListItem[] | null
  products: Product[]
  /** Último X-Shopping-Cycle visto. */
  cycle: string | null
  queue: QueueEntry[]
}

function isProduct(value: unknown): value is Product {
  return typeof value === 'object' && value !== null
    && 'id' in value && typeof value.id === 'string' && 'name' in value && typeof value.name === 'string'
    && 'category' in value && typeof value.category === 'string'
    && 'unit' in value && typeof value.unit === 'string' && isProductUnit(value.unit)
}

function isEntry(value: unknown): value is QueueEntry {
  if (typeof value !== 'object' || value === null) return false
  const entry = value as Record<string, unknown>
  return typeof entry.productId === 'string' && typeof entry.add === 'boolean'
    && (entry.itemId === null || typeof entry.itemId === 'string')
    && (entry.localId === null || typeof entry.localId === 'string')
    && (entry.status === null || isShoppingListStatus(entry.status))
    && (entry.cycle === null || typeof entry.cycle === 'string')
}

function parse(raw: string | null): OfflineData | null {
  if (!raw) return null
  try {
    const value: unknown = JSON.parse(raw)
    if (typeof value !== 'object' || value === null) return null
    const data = value as Record<string, unknown>
    if (data.version !== 1) return null
    if (typeof data.userId !== 'string' || typeof data.email !== 'string' || typeof data.familyId !== 'string') return null
    if (data.items !== null && !(Array.isArray(data.items) && data.items.every(isShoppingListItem))) return null
    if (!Array.isArray(data.products) || !data.products.every(isProduct)) return null
    if (data.cycle !== null && typeof data.cycle !== 'string') return null
    if (!Array.isArray(data.queue) || !data.queue.every(isEntry)) return null
    return {
      userId: data.userId, email: data.email, familyId: data.familyId, items: data.items as ShoppingListItem[] | null,
      products: data.products as Product[], cycle: data.cycle as string | null, queue: data.queue as QueueEntry[],
    }
  } catch {
    return null
  }
}

/** O que está guardado; JSON inválido, versão ou formato desconhecido valem como "nada guardado". */
export function readOffline(): OfflineData | null {
  try {
    return parse(window.localStorage.getItem(OFFLINE_STORAGE_KEY))
  } catch {
    return null
  }
}

function write(data: OfflineData) {
  try {
    window.localStorage.setItem(OFFLINE_STORAGE_KEY, JSON.stringify({ version: 1, ...data }))
  } catch {
    // Cota cheia ou armazenamento bloqueado: o app segue só em memória.
  }
}

export function clearOffline() {
  try {
    window.localStorage.removeItem(OFFLINE_STORAGE_KEY)
  } catch {
    // Sem armazenamento, não há o que apagar.
  }
}

/**
 * Registra de quem são os dados. Conta ou família diferente da guardada apaga tudo antes (R11, R12).
 * Sem `familyId` (login, antes de carregar a família) só confere a conta.
 */
export function rememberIdentity(userId: string, familyId: string | null, email = '') {
  const stored = readOffline()
  if (stored && (stored.userId !== userId || (familyId !== null && stored.familyId !== familyId))) clearOffline()
  const current = stored && stored.userId === userId && (familyId === null || stored.familyId === familyId) ? stored : null
  if (familyId === null) {
    if (current && email && current.email !== email) write({ ...current, email })
    return
  }
  write(current ? { ...current, email: email || current.email }
    : { userId, email, familyId, items: null, products: [], cycle: null, queue: [] })
}

function update(change: (data: OfflineData) => OfflineData) {
  const stored = readOffline()
  if (stored) write(change(stored))
}

export function saveList(items: ShoppingListItem[], cycle: string | null) {
  update((data) => ({ ...data, items, cycle }))
}

export function saveProducts(products: Product[]) {
  // Só id, nome, categoria e unidade (R10).
  update((data) => ({ ...data, products: products.map(({ id, name, category, unit }) => ({ id, name, category, unit })) }))
}

export function saveQueue(queue: QueueEntry[]) {
  update((data) => ({ ...data, queue }))
}
