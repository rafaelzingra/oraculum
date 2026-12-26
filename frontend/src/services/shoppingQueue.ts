import type { Product } from '../types/product'
import type { ShoppingListItem, ShoppingListStatus } from '../types/shoppingList'
import type { QueueEntry } from './offlineStore'
import { SHOPPING_TIMEOUT_MS, addShoppingListItem, updateShoppingListItemStatus } from './shoppingList'
import type { MutationResult } from './mutation'

export type QueueChange = {
  productId: string
  status: ShoppingListStatus
  /** Escolhido na busca durante o finalizar: vai como `add` mesmo já estando na lista, para entrar na lista nova. */
  add?: boolean
}

/**
 * R4: no máximo uma entrada por produto, com o estado final. `base` é a lista do servidor (sem a fila por cima).
 * Voltar o item existente ao estado do servidor remove a entrada; adicionar e depois marcar vira um `add` só.
 */
export function enqueue(
  queue: QueueEntry[], change: QueueChange, base: ShoppingListItem[], cycle: string | null, inFlight: QueueEntry[] = [],
): QueueEntry[] {
  const existing = queue.find((entry) => entry.productId === change.productId)
  const server = base.find((item) => item.productId === change.productId)
  if (existing?.add && !server) {
    return queue.map((entry) => entry === existing ? { ...entry, status: change.status } : entry)
  }
  if (server && !change.add) {
    const rest = queue.filter((entry) => entry !== existing)
    // Servidor já tem o produto (talvez adicionado pelo outro): fica só a mudança de estado, se houver.
    // Entrada com envio em andamento não some: a resposta ainda vai mudar o servidor, e o toque novo precisa ser reenviado.
    const sending = existing !== undefined && inFlight.some((sent) => sameEntry(sent, existing))
    if (change.status === server.status && !sending) return rest
    const entry: QueueEntry = { productId: change.productId, add: false, itemId: server.id, localId: null, status: change.status, cycle }
    return existing ? queue.map((current) => current === existing ? entry : current) : [...rest, entry]
  }
  const entry: QueueEntry = {
    productId: change.productId, add: true, itemId: null, localId: crypto.randomUUID(), status: change.status, cycle,
  }
  return [...queue.filter((current) => current !== existing), entry]
}

/** R8: a lista do servidor com as entradas da fila por cima; produto novo vira item local. */
export function overlay(items: ShoppingListItem[], queue: QueueEntry[], products: Product[]): ShoppingListItem[] {
  if (queue.length === 0) return items
  const byProduct = new Map(queue.map((entry) => [entry.productId, entry]))
  const listed = new Set(items.map((item) => item.productId))
  const shown = items.map((item) => {
    const entry = byProduct.get(item.productId)
    return entry?.status && entry.status !== item.status ? { ...item, status: entry.status } : item
  })
  for (const entry of queue) {
    if (!entry.add || listed.has(entry.productId)) continue
    const product = products.find((candidate) => candidate.id === entry.productId)
    if (!product) continue
    shown.push({
      id: entry.localId ?? entry.productId, productId: product.id, name: product.name, category: product.category,
      unit: product.unit, status: entry.status ?? 'necessary', fixed: false, addedByMe: true,
    })
  }
  return shown
}

/**
 * Tira da fila o que a lista nova do servidor já torna inútil: marcação de item que sumiu ou de outra geração
 * da lista (R7, R9). Entradas `add` ficam.
 */
export function prune(queue: QueueEntry[], items: ShoppingListItem[], cycle: string | null): QueueEntry[] {
  const kept = queue.filter((entry) => entry.add
    || (items.some((item) => item.id === entry.itemId) && (entry.cycle === null || cycle === null || entry.cycle === cycle)))
  return kept.length === queue.length ? queue : kept
}

export type FlushFailure = 'offline' | 'server' | 'auth'

export type FlushResult = {
  /** Entradas resolvidas (enviadas ou descartadas por 4xx): saem da fila, se ainda iguais. */
  settled: QueueEntry[]
  /** Entradas descartadas por 4xx: a lista do servidor mudou e a tela precisa ler de novo. */
  discarded: QueueEntry[]
  /** Itens devolvidos pelo servidor nas chamadas que deram certo. */
  applied: ShoppingListItem[]
  /** Por que parou; `null` quando tudo foi resolvido. */
  failure: FlushFailure | null
}

type Verdict = 'ok' | 'discard' | FlushFailure

/** Decide pelo status e pela causa, nunca pelo corpo da resposta. */
function verdict(result: MutationResult<unknown>): Verdict {
  if (result.outcome === 'success') return 'ok'
  const cause = result.outcome === 'rejected' ? 'rejected' : result.cause
  if (cause === 'rejected') return 'discard'
  if (cause === 'auth') return 'auth'
  if (cause === 'network' || cause === 'timeout') return 'offline'
  return 'server'
}

/** Mesma entrada (para tirar da fila só o que foi enviado, sem apagar um toque novo no mesmo produto). */
export function sameEntry(left: QueueEntry, right: QueueEntry): boolean {
  return left.productId === right.productId && left.add === right.add && left.itemId === right.itemId
    && left.localId === right.localId && left.status === right.status && left.cycle === right.cycle
}

/** Envia em ordem, uma por vez, cada chamada com limite de 8 s. Para na primeira falha que não é 4xx. */
export async function flush(queue: QueueEntry[], timeoutMs = SHOPPING_TIMEOUT_MS): Promise<FlushResult> {
  const settled: QueueEntry[] = []
  const discarded: QueueEntry[] = []
  const applied: ShoppingListItem[] = []
  for (const entry of queue) {
    let outcome: Verdict
    if (entry.add) {
      const added = await addShoppingListItem(entry.productId, timeoutMs)
      outcome = verdict(added)
      if (added.outcome === 'success') {
        applied.push(added.value)
        const wanted = entry.status ?? 'necessary'
        if (added.value.status !== wanted) {
          // 201: o item acabou de entrar, sem cabeçalho. 200: já estava na lista (p. ex. fixo mantido), vai com o ciclo.
          const patched = await updateShoppingListItemStatus(added.value.id, wanted, added.status === 200 ? entry.cycle : null, timeoutMs)
          if (patched.outcome === 'success') applied.push(patched.value)
          // 4xx descarta só o estado: o produto adicionado fica.
          outcome = verdict(patched)
        }
      }
    } else if (entry.itemId && entry.status) {
      const patched = await updateShoppingListItemStatus(entry.itemId, entry.status, entry.cycle, timeoutMs)
      outcome = verdict(patched)
      if (patched.outcome === 'success') applied.push(patched.value)
    } else {
      outcome = 'discard'
    }
    if (outcome === 'ok' || outcome === 'discard') {
      settled.push(entry)
      if (outcome === 'discard') discarded.push(entry)
      continue
    }
    return { settled, discarded, applied, failure: outcome }
  }
  return { settled, discarded, applied, failure: null }
}
