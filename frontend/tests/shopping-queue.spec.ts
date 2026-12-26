import { expect, test } from '@playwright/test'
import { clearOffline, OFFLINE_STORAGE_KEY, readOffline, rememberIdentity, saveList, saveProducts, saveQueue, type QueueEntry } from '../src/services/offlineStore'
import { enqueue, flush, overlay, prune } from '../src/services/shoppingQueue'
import type { ShoppingListItem } from '../src/types/shoppingList'
import type { Product } from '../src/types/product'

// Feature 077: unitários sem `page`. Armazenamento e `fetch` são simulados.
const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
function item(n: number, extra: Partial<ShoppingListItem> = {}): ShoppingListItem {
  return { id: uuid(100 + n), productId: uuid(200 + n), name: `Item ${n}`, category: 'pantry_staples', unit: 'unidade', status: 'necessary', fixed: false, ...extra }
}
const product = (n: number): Product => ({ id: uuid(200 + n), name: `Item ${n}`, category: 'pantry_staples', unit: 'unidade' })
const entry = (n: number, extra: Partial<QueueEntry> = {}): QueueEntry =>
  ({ productId: uuid(200 + n), add: false, itemId: uuid(100 + n), localId: null, status: 'completed', cycle: '5', ...extra })

type Memory = { data: Map<string, string>; failWrites: boolean }
function installStorage(): Memory {
  const memory: Memory = { data: new Map(), failWrites: false }
  const localStorage = {
    getItem: (key: string) => memory.data.get(key) ?? null,
    setItem: (key: string, value: string) => { if (memory.failWrites) throw new Error('quota'); memory.data.set(key, value) },
    removeItem: (key: string) => { memory.data.delete(key) },
  }
  Object.assign(globalThis, { window: { localStorage } })
  return memory
}

test.describe('enqueue', () => {
  test('a toggle on a server item becomes one entry with the final state and the cycle', () => {
    const queue = enqueue([], { productId: uuid(201), status: 'completed' }, [item(1)], '5')
    expect(queue).toEqual([entry(1)])
  })

  test('toggling and toggling back removes the entry', () => {
    const base = [item(1)]
    const once = enqueue([], { productId: uuid(201), status: 'completed' }, base, '5')
    expect(enqueue(once, { productId: uuid(201), status: 'necessary' }, base, '5')).toEqual([])
  })

  test('adding and then marking becomes a single add with the final state', () => {
    const added = enqueue([], { productId: uuid(201), status: 'necessary' }, [], '5')
    expect(added).toHaveLength(1)
    expect(added[0]).toMatchObject({ add: true, itemId: null, status: 'necessary' })
    expect(added[0].localId).toMatch(/^[0-9a-f-]{36}$/)
    const marked = enqueue(added, { productId: uuid(201), status: 'completed' }, [], '5')
    expect(marked).toHaveLength(1)
    expect(marked[0]).toMatchObject({ add: true, status: 'completed', localId: added[0].localId })
  })

  test('an add whose product the server now has turns into a state change without duplicating', () => {
    const added = enqueue([], { productId: uuid(201), status: 'necessary' }, [], '5')
    const queue = enqueue(added, { productId: uuid(201), status: 'completed' }, [item(1)], '5')
    expect(queue).toEqual([entry(1)])
  })

  test('undoing a change whose send is in flight keeps an entry with the last state', () => {
    const base = [item(1)]
    const sending = enqueue([], { productId: uuid(201), status: 'completed' }, base, '5')
    const queue = enqueue(sending, { productId: uuid(201), status: 'necessary' }, base, '5', sending)
    expect(queue).toEqual([entry(1, { status: 'necessary' })])
  })

  test('different products keep one entry each', () => {
    const base = [item(1), item(2)]
    let queue = enqueue([], { productId: uuid(201), status: 'completed' }, base, '5')
    queue = enqueue(queue, { productId: uuid(202), status: 'completed' }, base, '5')
    expect(queue.map((current) => current.productId)).toEqual([uuid(201), uuid(202)])
  })
})

test.describe('overlay', () => {
  test('puts queue states over server items and keeps the same list without a queue', () => {
    const items = [item(1), item(2)]
    expect(overlay(items, [], [])).toBe(items)
    const shown = overlay(items, [entry(1)], [product(1), product(2)])
    expect(shown.map((current) => current.status)).toEqual(['completed', 'necessary'])
    expect(shown[1]).toBe(items[1])
  })

  test('an add that is not on the server becomes a local item with the local id', () => {
    const queue = [entry(3, { add: true, itemId: null, localId: uuid(900), status: 'necessary' })]
    const shown = overlay([item(1)], queue, [product(1), product(3)])
    expect(shown).toHaveLength(2)
    expect(shown[1]).toMatchObject({ id: uuid(900), productId: uuid(203), name: 'Item 3', status: 'necessary', addedByMe: true, fixed: false })
  })

  test('an add the server already has does not create a second item', () => {
    const queue = [entry(1, { add: true, itemId: null, localId: uuid(900), status: 'completed' })]
    const shown = overlay([item(1)], queue, [product(1)])
    expect(shown).toHaveLength(1)
    expect(shown[0].status).toBe('completed')
  })
})

test.describe('prune', () => {
  test('drops state changes of removed items and of another generation, keeps adds', () => {
    const queue = [entry(1), entry(2), entry(3, { add: true, itemId: null, localId: uuid(900) }), entry(4, { cycle: null })]
    const kept = prune(queue, [item(1), item(4)], '5')
    expect(kept.map((current) => current.productId)).toEqual([uuid(201), uuid(203), uuid(204)])
    expect(prune(queue, [item(1), item(2), item(4)], '6').map((current) => current.productId)).toEqual([uuid(203), uuid(204)])
    expect(prune([entry(1)], [item(1)], '5')).toHaveLength(1)
  })
})

test.describe('offlineStore', () => {
  test.beforeEach(() => { installStorage() })
  test.afterEach(() => { Reflect.deleteProperty(globalThis, 'window') })

  test('keeps list, products, queue and identity, and nothing else', () => {
    rememberIdentity('u1', 'f1', 'me@example.com')
    saveList([item(1)], '7')
    saveProducts([{ ...product(1), extra: 'x' } as Product])
    saveQueue([entry(1)])
    const data = readOffline()
    expect(data).toMatchObject({ userId: 'u1', familyId: 'f1', email: 'me@example.com', cycle: '7', products: [product(1)], queue: [entry(1)] })
    expect(data?.items).toEqual([item(1)])
    expect(Object.keys(JSON.parse(window.localStorage.getItem(OFFLINE_STORAGE_KEY) ?? '{}')).sort())
      .toEqual(['cycle', 'email', 'familyId', 'items', 'products', 'queue', 'userId', 'version'])
  })

  test('another account or family wipes everything; the same keeps it', () => {
    rememberIdentity('u1', 'f1', 'me@example.com')
    saveQueue([entry(1)])
    rememberIdentity('u1', 'f1', 'me@example.com')
    expect(readOffline()?.queue).toHaveLength(1)
    rememberIdentity('u1', null)
    expect(readOffline()?.queue).toHaveLength(1)
    rememberIdentity('u2', 'f1', 'other@example.com')
    expect(readOffline()).toMatchObject({ userId: 'u2', queue: [], items: null })
    saveQueue([entry(1)])
    rememberIdentity('u2', 'f2', 'other@example.com')
    expect(readOffline()).toMatchObject({ familyId: 'f2', queue: [] })
  })

  test('a login of another account before the family is known wipes the data', () => {
    rememberIdentity('u1', 'f1', 'me@example.com')
    saveQueue([entry(1)])
    rememberIdentity('u2', null)
    expect(readOffline()).toBeNull()
  })

  test('invalid JSON, unknown version and unknown shape count as nothing stored', () => {
    const key = OFFLINE_STORAGE_KEY
    window.localStorage.setItem(key, '{oops')
    expect(readOffline()).toBeNull()
    window.localStorage.setItem(key, JSON.stringify({ version: 2, userId: 'u', email: '', familyId: 'f', items: null, products: [], cycle: null, queue: [] }))
    expect(readOffline()).toBeNull()
    window.localStorage.setItem(key, JSON.stringify({ version: 1, userId: 'u', email: '', familyId: 'f', items: [{ id: 1 }], products: [], cycle: null, queue: [] }))
    expect(readOffline()).toBeNull()
    window.localStorage.setItem(key, JSON.stringify({ version: 1, userId: 'u', email: '', familyId: 'f', items: null, products: [], cycle: null, queue: [{ productId: 1 }] }))
    expect(readOffline()).toBeNull()
  })

  test('a failing write is ignored and clearOffline empties the key', () => {
    const memory = installStorage()
    rememberIdentity('u1', 'f1', 'me@example.com')
    memory.failWrites = true
    expect(() => saveQueue([entry(1)])).not.toThrow()
    expect(readOffline()?.queue).toEqual([])
    memory.failWrites = false
    clearOffline()
    expect(readOffline()).toBeNull()
  })
})

// `flush` decide pelo status HTTP, nunca pelo corpo.
type Call = { method: string; url: string; cycle: string | null; body: unknown }
type Reply = { status: number; json?: unknown; text?: string } | 'network' | 'timeout' | 'hang'
function stubFetch(replies: Reply[]): Call[] {
  const calls: Call[] = []
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const headers = new Headers(init?.headers)
    calls.push({ method: init?.method ?? 'GET', url: String(input), cycle: headers.get('X-Shopping-Cycle'),
      body: typeof init?.body === 'string' ? JSON.parse(init.body) : undefined })
    const reply = replies.shift() ?? { status: 500 }
    if (reply === 'network') throw new TypeError('Failed to fetch')
    if (reply === 'timeout') throw new DOMException('timeout', 'TimeoutError')
    if (reply === 'hang') return new Promise<Response>((_, reject) => { init?.signal?.addEventListener('abort', () => reject(init.signal?.reason)) })
    return new Response(reply.text ?? JSON.stringify(reply.json ?? {}), { status: reply.status })
  }) as typeof fetch
  return calls
}
const rejected = (status: number) => ({ status, json: { error: 'x', code: 'MUTATION_REJECTED' } })

test.describe('flush', () => {
  test('a state change sends the item id and the cycle header, and settles on 200', async () => {
    const calls = stubFetch([{ status: 200, json: item(1, { status: 'completed' }) }])
    const result = await flush([entry(1)])
    expect(calls).toEqual([{ method: 'PATCH', url: `/families/me/shopping-list/items/${uuid(101)}/status`, cycle: '5', body: { status: 'completed' } }])
    expect(result.failure).toBeNull()
    expect(result.settled).toEqual([entry(1)])
    expect(result.applied).toHaveLength(1)
  })

  test('no cycle on the entry sends no header', async () => {
    const calls = stubFetch([{ status: 200, json: item(1, { status: 'completed' }) }])
    await flush([entry(1, { cycle: null })])
    expect(calls[0].cycle).toBeNull()
  })

  test('409, 404 and 422 discard the entry even with an unexpected body, and the next one still goes', async () => {
    const calls = stubFetch([rejected(409), { status: 404, text: 'not json' }, { status: 422, json: { weird: true } }, { status: 409, text: '<html>' },
      { status: 200, json: item(5, { status: 'completed' }) }])
    const queue = [entry(1), entry(2), entry(3), entry(4), entry(5)]
    const result = await flush(queue)
    expect(calls).toHaveLength(5)
    expect(result.settled).toEqual(queue)
    expect(result.failure).toBeNull()
  })

  test('5xx keeps the entry and stops', async () => {
    const calls = stubFetch([{ status: 503, text: 'busy' }])
    const result = await flush([entry(1), entry(2)])
    expect(calls).toHaveLength(1)
    expect(result).toMatchObject({ settled: [], failure: 'server' })
  })

  test('network failure and timeout keep the entry and report offline', async () => {
    stubFetch(['network'])
    expect(await flush([entry(1)])).toMatchObject({ settled: [], failure: 'offline' })
    stubFetch(['timeout'])
    expect(await flush([entry(1)])).toMatchObject({ settled: [], failure: 'offline' })
  })

  test('a call without answer is cut at the limit and counts as offline', async () => {
    stubFetch(['hang'])
    const started = Date.now()
    expect(await flush([entry(1)], 50)).toMatchObject({ settled: [], failure: 'offline' })
    expect(Date.now() - started).toBeLessThan(2000)
  })

  test('401 and 403 stop the sending and keep the entries', async () => {
    const calls = stubFetch([{ status: 401, text: '' }])
    expect(await flush([entry(1), entry(2)])).toMatchObject({ settled: [], failure: 'auth' })
    expect(calls).toHaveLength(1)
    stubFetch([{ status: 403, text: '' }])
    expect(await flush([entry(1)])).toMatchObject({ settled: [], failure: 'auth' })
  })

  test('an add that returns 201 and already has the wanted state sends only the POST', async () => {
    const calls = stubFetch([{ status: 201, json: item(1) }])
    const result = await flush([entry(1, { add: true, itemId: null, status: 'necessary' })])
    expect(calls.map((call) => call.method)).toEqual(['POST'])
    expect(result.settled).toHaveLength(1)
  })

  test('an add with a final state patches the new item without the cycle on 201', async () => {
    const calls = stubFetch([{ status: 201, json: item(1) }, { status: 200, json: item(1, { status: 'completed' }) }])
    await flush([entry(1, { add: true, itemId: null })])
    expect(calls.map((call) => call.method)).toEqual(['POST', 'PATCH'])
    expect(calls[1].url).toBe(`/families/me/shopping-list/items/${uuid(101)}/status`)
    expect(calls[1].cycle).toBeNull()
  })

  test('an add that returns 200 (already on the list) patches with the cycle, and a 409 drops only the state', async () => {
    const calls = stubFetch([{ status: 200, json: item(1, { fixed: true }) }, rejected(409)])
    const result = await flush([entry(1, { add: true, itemId: null })])
    expect(calls[1].cycle).toBe('5')
    expect(result.failure).toBeNull()
    expect(result.settled).toHaveLength(1)
    expect(result.applied).toHaveLength(1)
  })

  test('a rejected add is discarded', async () => {
    stubFetch([rejected(409)])
    const result = await flush([entry(1, { add: true, itemId: null })])
    expect(result).toMatchObject({ failure: null, applied: [] })
    expect(result.settled).toHaveLength(1)
  })
})
