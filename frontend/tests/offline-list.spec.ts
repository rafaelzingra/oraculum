import { expect, test, type BrowserContext, type Page } from '@playwright/test'
import { chooseProduct, openShopping } from './helpers'

// Feature 077: lista de compras sem sinal. Servidor simulado por `page.route`; "sem sinal" é o servidor fora do ar
// (`down`) ou `context.setOffline`. O service worker tem o próprio spec (offline-shell.spec.ts).
type Item = { id: string; productId: string; name: string; category: string; unit: string; status: 'necessary' | 'completed'; fixed: boolean }
const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const item = (n: number, name: string, extra: Partial<Item> = {}): Item => ({
  id: uuid(100 + n), productId: uuid(200 + n), name, category: 'pantry_staples', unit: 'unidade', status: 'necessary', fixed: false, ...extra,
})
const catalogOf = (...entries: Item[]) => entries.map(({ productId, name, category, unit }) => ({ id: productId, name, category, unit }))

/** Rotas que dá para derrubar, travar ou segurar uma a uma. */
type RouteName = 'me' | 'family' | 'list' | 'fixed' | 'remove' | 'finish' | 'add' | 'dismiss'
/** `down`: rede cai; `hang`: nunca responde; `error`: 500 sem executar. */
type Failure = 'down' | 'hang' | 'error'
type Suggestion = { productId: string; name: string; category: string; unit: string; reason: string }

type Server = {
  items: Item[]
  catalog: ReturnType<typeof catalogOf>
  cycle: number
  down: boolean
  hang: boolean
  /** Segura as respostas do PATCH de status até ser liberada (sinal lento). */
  patchGate: Promise<void> | null
  /** Sessão: 'ok', ou 'expired' (401 em tudo). */
  session: 'ok' | 'expired'
  user: { id: string; email: string }
  log: string[]
  nextId: number
  suggestions: Suggestion[]
  fail: Partial<Record<RouteName, Failure>>
  /** Segura a resposta já calculada (o servidor executou, a resposta demora). */
  hold: Partial<Record<RouteName, Promise<void>>>
  /** Feature 085: o DELETE responde com este status (o item já saiu do servidor) e, se houver, depois deste atraso. */
  removeStatus?: 401 | 403 | 409
  removeDelayMs?: number
}
const newServer = (items: Item[], extra: Item[] = []): Server => ({
  items, catalog: catalogOf(...items, ...extra), cycle: 0, down: false, hang: false, patchGate: null, session: 'ok',
  user: { id: 'user-1', email: 'person@example.com' }, log: [], nextId: 900, suggestions: [], fail: {}, hold: {},
})

async function mock(page: Page, server: Server) {
  const gate = async (route: Parameters<Parameters<Page['route']>[1]>[0], name?: RouteName) => {
    const failure = name && server.fail[name]
    if (failure === 'down') { await route.abort('failed'); return false }
    if (failure === 'hang') { await new Promise(() => undefined); return false }
    if (failure === 'error') { await route.fulfill({ status: 500, body: 'x' }); return false }
    if (server.down) { await route.abort('failed'); return false }
    if (server.hang) { await new Promise(() => undefined); return false }
    if (server.session === 'expired') { await route.fulfill({ status: 401, body: '' }); return false }
    return true
  }
  const rejected = (route: Parameters<Parameters<Page['route']>[1]>[0], error: string) =>
    route.fulfill({ status: 409, json: { error, code: 'MUTATION_REJECTED' } })
  await page.route('**/users/**', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/**', (r) => r.fulfill({ json: [] }))
  await page.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', async (r) => { if (await gate(r, 'me')) { await server.hold.me; await r.fulfill({ json: server.user }) } })
  await page.route('**/auth/login', async (r) => { if (!server.down) { server.session = 'ok'; server.log.push('login'); await r.fulfill({ json: {} }) } else await r.abort('failed') })
  await page.route('**/auth/logout', (r) => { if (server.down) return r.abort('failed'); server.log.push('logout'); return r.fulfill({ status: 200, body: '' }) })
  await page.route('**/families/me', async (r) => { if (await gate(r, 'family')) await r.fulfill({ json: { id: 'family-1', name: 'Family' } }) })
  await page.route('**/families/me/members', async (r) => { if (await gate(r)) await r.fulfill({ json: [] }) })
  await page.route('**/families/me/products', async (r) => { if (await gate(r)) await r.fulfill({ json: server.catalog }) })
  await page.route('**/families/me/shopping-list/suggestions', async (r) => { if (await gate(r)) await r.fulfill({ json: server.suggestions }) })
  await page.route('**/families/me/shopping-list/suggestions/*/dismissal', async (r) => { if (await gate(r, 'dismiss')) await r.fulfill({ status: 204, body: '' }) })
  await page.route('**/families/me/shopping-list/items/*', async (r) => {
    if (!(await gate(r, 'remove'))) return
    const id = r.request().url().split('/items/')[1]
    server.log.push(`DELETE ${id}`)
    if (server.removeDelayMs) await new Promise((resolve) => setTimeout(resolve, server.removeDelayMs))
    await server.hold.remove
    if (server.removeStatus === 409) {
      server.items = server.items.filter((entry) => entry.id !== id)
      return rejected(r, 'Item not found.')
    }
    if (server.removeStatus) return r.fulfill({ status: server.removeStatus, body: '' })
    server.items = server.items.filter((entry) => entry.id !== id)
    await r.fulfill({ json: { id, deleted: true } })
  })
  await page.route('**/families/me/shopping-list/items/*/fixed', async (r) => {
    if (!(await gate(r, 'fixed'))) return
    const id = r.request().url().split('/items/')[1].split('/')[0]
    const found = server.items.find((entry) => entry.id === id)
    if (!found) return rejected(r, 'Item not found.')
    found.fixed = (r.request().postDataJSON() as { fixed: boolean }).fixed
    const answer = { ...found }
    await server.hold.fixed
    await r.fulfill({ json: answer })
  })
  await page.route('**/families/me/shopping-list', async (r) => {
    if (!(await gate(r, 'list'))) return
    if (r.request().method() !== 'GET') return r.fulfill({ status: 500, body: 'x' })
    server.log.push('GET list')
    const answer = { json: structuredClone(server.items), headers: { 'X-Shopping-Cycle': String(server.cycle) } }
    await server.hold.list
    return r.fulfill(answer)
  })
  await page.route('**/families/me/shopping-list/items', async (r) => {
    if (!(await gate(r, 'add'))) return
    const { productId } = r.request().postDataJSON() as { productId: string }
    server.log.push(`POST ${productId}`)
    const existing = server.items.find((entry) => entry.productId === productId)
    if (existing) return r.fulfill({ status: 200, json: existing })
    const product = server.catalog.find((entry) => entry.id === productId)
    if (!product) return rejected(r, 'Product not found.')
    const created = { ...product, id: uuid(server.nextId++), productId, status: 'necessary' as const, fixed: false }
    server.items.push(created)
    return r.fulfill({ status: 201, json: created })
  })
  await page.route('**/families/me/shopping-list/items/*/status', async (r) => {
    if (!(await gate(r))) return
    const id = r.request().url().split('/items/')[1].split('/')[0]
    const { status } = r.request().postDataJSON() as { status: 'necessary' | 'completed' }
    const cycle = r.request().headers()['x-shopping-cycle']
    server.log.push(`PATCH ${id} ${status}${cycle === undefined ? '' : ` @${cycle}`}`)
    if (server.patchGate) await server.patchGate
    if (cycle !== undefined && cycle !== String(server.cycle)) return rejected(r, 'The list changed.')
    const found = server.items.find((entry) => entry.id === id)
    if (!found) return rejected(r, 'Item not found.')
    found.status = status
    return r.fulfill({ json: found })
  })
  await page.route('**/families/me/shopping-list/finish', async (r) => {
    if (!(await gate(r, 'finish'))) return
    server.log.push('FINISH')
    server.items = server.items.filter((entry) => entry.fixed).map((entry) => ({ ...entry, status: 'necessary' }))
    server.cycle += 1
    const answer = structuredClone(server.items)
    await server.hold.finish
    return r.fulfill({ json: answer })
  })
}

async function open(page: Page, server: Server, theme: 'light' | 'dark' = 'light') {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.addInitScript((value) => window.localStorage.setItem('oraculum.theme', value), theme)
  await mock(page, server)
  await page.goto('/')
  await openShopping(page, 'Shopping list')
  await expect(page.getByRole('region', { name: 'Needed items' })).toBeVisible()
}

const needed = (page: Page) => page.getByRole('region', { name: 'Needed items' })
const done = (page: Page) => page.getByRole('region', { name: 'Completed items' })
const notice = (page: Page) => page.locator('#shopping-offline-notice')
const check = (page: Page, name: string) => page.getByRole('checkbox', { name: `Complete ${name}` })
const stored = (page: Page) => page.evaluate(() => JSON.parse(window.localStorage.getItem('oraculum.offline.v1') ?? 'null') as { queue: unknown[]; items: unknown[] | null } | null)
const back = (page: Page) => page.evaluate(() => window.dispatchEvent(new Event('online')))
const noHorizontalScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)

/** Abre a lista com sinal, deixa guardar e reabre com o servidor fora do ar (C1). */
async function reopenWithoutSignal(page: Page, server: Server) {
  await expect.poll(async () => (await stored(page))?.items?.length ?? -1).toBeGreaterThan(0)
  server.down = true
  await page.reload()
}

test('C1: with the list opened once, reloading without signal opens the stored list without waiting for the server', async ({ page }) => {
  const server = newServer([item(1, 'Milk'), item(2, 'Rice', { status: 'completed' })])
  await open(page, server)
  await reopenWithoutSignal(page, server)
  await expect(page.getByRole('heading', { name: 'Shopping list', level: 2 })).toBeVisible()
  await expect(needed(page)).toContainText('Milk')
  await page.getByRole('button', { name: /Completed/ }).click()
  await expect(done(page)).toContainText('Rice')
  await expect(notice(page)).toContainText('No signal')
  await expect(page).toHaveURL(/#shopping-list\/list$/)
})

test('C1: with a server that never answers the stored list shows at once', async ({ page }) => {
  const server = newServer([item(1, 'Milk')])
  await open(page, server)
  await expect.poll(async () => (await stored(page))?.items?.length ?? -1).toBe(1)
  server.hang = true
  await page.reload()
  await expect(needed(page)).toContainText('Milk', { timeout: 6000 })
})

test('first time without signal and nothing stored behaves as before', async ({ page }) => {
  const server = newServer([item(1, 'Milk')])
  server.down = true
  await page.setViewportSize({ width: 360, height: 740 })
  await mock(page, server)
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Complete Milk' })).toHaveCount(0)
})

test('C2: without signal check, uncheck and add change the screen at once, the counter grows and signal-only buttons are off', async ({ page }) => {
  const server = newServer([item(1, 'Milk'), item(2, 'Rice', { status: 'completed' })], [item(3, 'Beans')])
  await open(page, server)
  await reopenWithoutSignal(page, server)
  await expect(notice(page)).toContainText('No signal')
  await expect(notice(page)).not.toContainText('change')
  await check(page, 'Milk').click()
  await expect(needed(page)).not.toContainText('Milk')
  await expect(notice(page)).toContainText('No signal. 1 change to send.')
  await page.getByRole('button', { name: /Completed/ }).click()
  await page.getByRole('checkbox', { name: 'Mark necessary Rice' }).click()
  await expect(needed(page)).toContainText('Rice')
  await expect(notice(page)).toContainText('2 changes to send')
  await chooseProduct(page.getByRole('combobox', { name: 'Product', exact: true }), 'beans')
  await expect(needed(page)).toContainText('Beans')
  await expect(notice(page)).toContainText('3 changes to send')
  // Adicionar e marcar viram uma mudança só.
  await check(page, 'Beans').click()
  await expect(notice(page)).toContainText('3 changes to send')
  // Sem sinal, o que precisa de sinal fica desligado e a linha diz por quê.
  await expect(page.getByRole('button', { name: 'Finish shopping' })).toBeDisabled()
  await expect(page.getByRole('button', { name: 'Finish shopping' })).toHaveAccessibleDescription(/Finishing, removing, marking as fixed and suggestions need a signal/)
  await page.getByRole('button', { name: 'Actions for Rice' }).click()
  await expect(page.getByRole('button', { name: 'Mark as fixed Rice' })).toBeDisabled()
  await expect(page.getByRole('button', { name: 'Remove Rice from shopping list' })).toBeDisabled()
  expect(await noHorizontalScroll(page)).toBe(true)
})

test('C3: closing and opening keeps list and queue; with signal back everything is sent and the notice goes away', async ({ page }) => {
  const server = newServer([item(1, 'Milk'), item(2, 'Rice')], [item(3, 'Beans')])
  await open(page, server)
  await reopenWithoutSignal(page, server)
  await check(page, 'Milk').click()
  await chooseProduct(page.getByRole('combobox', { name: 'Product', exact: true }), 'beans')
  await expect(notice(page)).toContainText('2 changes to send')
  await page.reload()
  await expect(notice(page)).toContainText('2 changes to send')
  await expect(needed(page)).toContainText('Beans')
  await expect(needed(page)).not.toContainText('Milk')
  expect(server.items.find((entry) => entry.name === 'Milk')?.status).toBe('necessary')

  server.down = false
  await back(page)
  await expect(notice(page)).toHaveCount(1)
  await expect(notice(page).getByRole('status')).toHaveCount(0)
  expect(server.items.find((entry) => entry.name === 'Milk')?.status).toBe('completed')
  expect(server.items.map((entry) => entry.name)).toContain('Beans')
  expect((await stored(page))?.queue).toEqual([])
  // Cada coisa foi enviada uma vez só.
  expect(server.log.filter((line) => line.startsWith('POST'))).toHaveLength(1)
  expect(server.log.filter((line) => line.startsWith('PATCH'))).toHaveLength(1)
})

test('with signal a tap shows at once and is sent in the background without any notice', async ({ page }) => {
  const server = newServer([item(1, 'Milk')])
  await open(page, server)
  await check(page, 'Milk').click()
  await expect(needed(page)).not.toContainText('Milk')
  await expect.poll(() => server.items[0].status).toBe('completed')
  await expect(notice(page).getByRole('status')).toHaveCount(0)
  await expect.poll(async () => (await stored(page))?.queue.length).toBe(0)
})

test('check and uncheck while the first PATCH is still in flight: the last tap wins on the server and on the screen', async ({ page }) => {
  const server = newServer([item(1, 'Milk')])
  await open(page, server)
  let release = () => undefined as void
  server.patchGate = new Promise<void>((resolve) => { release = resolve })
  await check(page, 'Milk').click()
  await expect.poll(() => server.log.some((line) => line.startsWith('PATCH'))).toBe(true)
  await page.getByRole('button', { name: /Completed/ }).click()
  await page.getByRole('checkbox', { name: 'Mark necessary Milk' }).click()
  await expect(needed(page)).toContainText('Milk')
  server.patchGate = null
  release()
  await expect.poll(() => server.items[0].status).toBe('necessary')
  await expect.poll(async () => (await stored(page))?.queue.length).toBe(0)
  await expect(needed(page)).toContainText('Milk')
  await expect(done(page)).not.toContainText('Milk')
  expect(server.log.filter((line) => line.startsWith('PATCH'))).toHaveLength(2)
})

test('C4: the other finished the purchase: the old mark is dropped, the fixed item of the new list is not marked, the added product enters', async ({ page }) => {
  const server = newServer([item(1, 'Milk'), item(2, 'Rice', { fixed: true })], [item(3, 'Beans')])
  await open(page, server)
  await reopenWithoutSignal(page, server)
  await check(page, 'Milk').click()
  await check(page, 'Rice').click()
  await chooseProduct(page.getByRole('combobox', { name: 'Product', exact: true }), 'beans')
  // Enquanto isso o outro finaliza a compra: sobra só o fixo e o ciclo muda.
  server.items = [item(2, 'Rice', { fixed: true })]
  server.cycle = 1
  server.down = false
  await back(page)
  await expect.poll(async () => (await stored(page))?.queue.length).toBe(0)
  const rice = server.items.find((entry) => entry.name === 'Rice')
  expect(rice?.status).toBe('necessary')
  expect(server.items.map((entry) => entry.name).sort()).toEqual(['Beans', 'Rice'])
  await expect(needed(page)).toContainText('Rice')
  await expect(needed(page)).toContainText('Beans')
  await expect(needed(page)).not.toContainText('Milk')
})

test('C4: the other removed the item: the mark is dropped and the item does not come back', async ({ page }) => {
  const server = newServer([item(1, 'Milk'), item(2, 'Rice')])
  await open(page, server)
  await reopenWithoutSignal(page, server)
  await check(page, 'Milk').click()
  server.items = server.items.filter((entry) => entry.name !== 'Milk')
  server.down = false
  await back(page)
  await expect.poll(async () => (await stored(page))?.queue.length).toBe(0)
  expect(server.items.map((entry) => entry.name)).toEqual(['Rice'])
  await expect(needed(page)).not.toContainText('Milk')
  await expect(done(page)).not.toContainText('Milk')
})

test('C4: a product added offline that came back as a kept fixed item stays and the mark is dropped', async ({ page }) => {
  const server = newServer([item(1, 'Milk')], [item(3, 'Beans')])
  await open(page, server)
  await reopenWithoutSignal(page, server)
  await chooseProduct(page.getByRole('combobox', { name: 'Product', exact: true }), 'beans')
  await check(page, 'Beans').click()
  // O outro finalizou a compra e Beans voltou como fixo da lista nova.
  server.items = [item(3, 'Beans', { fixed: true })]
  server.cycle = 4
  server.down = false
  await back(page)
  await expect.poll(async () => (await stored(page))?.queue.length).toBe(0)
  expect(server.items).toHaveLength(1)
  expect(server.items[0].status).toBe('necessary')
  await expect(needed(page)).toContainText('Beans')
})

test('C5: the same product added by both does not duplicate; changes on different items add up', async ({ page }) => {
  const server = newServer([item(1, 'Milk'), item(2, 'Rice')], [item(3, 'Beans')])
  await open(page, server)
  await reopenWithoutSignal(page, server)
  await chooseProduct(page.getByRole('combobox', { name: 'Product', exact: true }), 'beans')
  await check(page, 'Milk').click()
  // O outro adicionou Beans e marcou Rice.
  server.items.push(item(3, 'Beans', { id: uuid(150) }))
  server.items.find((entry) => entry.name === 'Rice')!.status = 'completed'
  server.down = false
  await back(page)
  await expect.poll(async () => (await stored(page))?.queue.length).toBe(0)
  expect(server.items.filter((entry) => entry.name === 'Beans')).toHaveLength(1)
  expect(server.items.find((entry) => entry.name === 'Milk')?.status).toBe('completed')
  expect(server.items.find((entry) => entry.name === 'Rice')?.status).toBe('completed')
  await expect(needed(page).getByRole('listitem').filter({ hasText: 'Beans' })).toHaveCount(1)
})

test('C6: expired session opens the stored list, then asks to sign in and sends nothing; the same account sends', async ({ page }) => {
  const server = newServer([item(1, 'Milk')])
  await open(page, server)
  await reopenWithoutSignal(page, server)
  await check(page, 'Milk').click()
  server.down = false
  server.session = 'expired'
  await back(page)
  await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible()
  await expect(page.getByText('Please sign in again.')).toBeVisible()
  expect(server.log.filter((line) => line.startsWith('PATCH'))).toEqual([])
  expect((await stored(page))?.queue).toHaveLength(1)
  await page.getByLabel('Email').fill('person@example.com')
  await page.getByLabel('Password').fill('Valid123!')
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await openShopping(page, 'Shopping list')
  await expect.poll(() => server.items[0].status).toBe('completed')
})

test('C6: another account signing in wipes the stored list and sends nothing', async ({ page }) => {
  const server = newServer([item(1, 'Milk')])
  await open(page, server)
  await reopenWithoutSignal(page, server)
  await check(page, 'Milk').click()
  server.down = false
  server.session = 'expired'
  await back(page)
  await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible()
  server.user = { id: 'user-2', email: 'other@example.com' }
  await page.getByLabel('Email').fill('other@example.com')
  await page.getByLabel('Password').fill('Valid123!')
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page.getByRole('heading', { name: /^Good (morning|afternoon|evening)/ })).toBeVisible()
  const wiped = await stored(page)
  expect(wiped).toMatchObject({ userId: 'user-2', items: null, queue: [] })
  expect(server.log.filter((line) => line.startsWith('PATCH'))).toEqual([])
  expect(server.items[0].status).toBe('necessary')
})

test('C7 and C8: signing out with changes to send warns first; after signing out nothing of the list stays on the phone', async ({ page }) => {
  const server = newServer([item(1, 'Milk')])
  await open(page, server)
  await reopenWithoutSignal(page, server)
  await check(page, 'Milk').click()
  server.down = false
  await page.locator('summary[aria-label^="Account options"]').click()
  await page.getByRole('button', { name: 'Sign out', exact: true }).click()
  await expect(page.getByText(/shopping list change to send/)).toBeVisible()
  await page.getByRole('button', { name: 'Cancel' }).click()
  await expect(page.getByRole('button', { name: 'Sign out', exact: true })).toBeVisible()
  expect(server.log).not.toContain('logout')
  await page.getByRole('button', { name: 'Sign out', exact: true }).click()
  await page.getByRole('button', { name: 'Sign out anyway' }).click()
  await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible()
  expect(await stored(page)).toBeNull()
  expect(await page.evaluate(() => Object.keys(window.localStorage).filter((key) => key.startsWith('oraculum.offline')))).toEqual([])
})

test('signing out without signal fails with an error and keeps the session and the stored data consistent', async ({ page }) => {
  const server = newServer([item(1, 'Milk')])
  await open(page, server)
  await reopenWithoutSignal(page, server)
  await page.locator('summary[aria-label^="Account options"]').click()
  await page.getByRole('button', { name: 'Sign out', exact: true }).click()
  await expect(page.getByText('Could not reach the server. Check your internet and try again.')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Shopping list', level: 2 })).toBeVisible()
  expect(await stored(page)).not.toBeNull()
})

test('C8: only list, catalog names, queue and ids are kept: no password, session, purchases or calendar', async ({ page }) => {
  const server = newServer([item(1, 'Milk')])
  await open(page, server)
  await page.getByLabel('Product', { exact: true }).fill('')
  await reopenWithoutSignal(page, server)
  await check(page, 'Milk').click()
  const keys = await page.evaluate(() => Object.keys(window.localStorage).sort())
  expect(keys.filter((key) => !['oraculum.language', 'oraculum.theme'].includes(key))).toEqual(['oraculum.offline.v1'])
  const raw = await page.evaluate(() => window.localStorage.getItem('oraculum.offline.v1') ?? '')
  expect(Object.keys(JSON.parse(raw)).sort()).toEqual(['cycle', 'email', 'familyId', 'items', 'products', 'queue', 'userId', 'version'])
  expect(raw).not.toMatch(/password|token|jwt|purchase|calendar|expense/i)
  expect(await page.evaluate(() => document.cookie)).toBe('')
})

test('C9: with signal the server is asked first and its version wins over the stored one', async ({ page }) => {
  const server = newServer([item(1, 'Milk')])
  await open(page, server)
  await expect.poll(async () => (await stored(page))?.items?.length ?? -1).toBe(1)
  server.items = [item(2, 'Rice')]
  await page.reload()
  await expect(needed(page)).toContainText('Rice')
  await expect(needed(page)).not.toContainText('Milk')
  await expect.poll(async () => JSON.stringify((await stored(page))?.items)).toContain('Rice')
})

test('C10: calls with a weak signal (no answer) do not lock any button', async ({ page }) => {
  const server = newServer([item(1, 'Milk'), item(2, 'Rice')])
  await open(page, server)
  server.hang = true
  await check(page, 'Milk').click()
  await check(page, 'Rice').click()
  await expect(needed(page)).not.toContainText('Milk')
  await expect(needed(page)).not.toContainText('Rice')
  await expect(page.getByRole('button', { name: 'Finish shopping' })).toBeEnabled()
  await page.getByRole('button', { name: /Completed/ }).click()
  await page.getByRole('checkbox', { name: 'Mark necessary Milk' }).click()
  await expect(needed(page)).toContainText('Milk')
})

test('with signal back the stored changes go before finishing the purchase', async ({ page }) => {
  const server = newServer([item(1, 'Milk'), item(2, 'Rice', { fixed: true })])
  await open(page, server)
  await reopenWithoutSignal(page, server)
  await check(page, 'Milk').click()
  server.down = false
  server.log.length = 0
  await back(page)
  await expect(page.getByRole('button', { name: 'Finish shopping' })).toBeEnabled()
  await page.getByRole('button', { name: 'Finish shopping' }).click()
  await page.getByRole('button', { name: 'Finish', exact: true }).click()
  await expect.poll(() => server.log.includes('FINISH')).toBe(true)
  const patch = server.log.findIndex((line) => line.startsWith('PATCH'))
  expect(patch).toBeGreaterThanOrEqual(0)
  expect(patch).toBeLessThan(server.log.indexOf('FINISH'))
})

test('finishing without signal with changes to send does not finish', async ({ page, context }: { page: Page; context: BrowserContext }) => {
  const server = newServer([item(1, 'Milk')])
  await open(page, server)
  await check(page, 'Milk').click()
  await expect.poll(async () => (await stored(page))?.queue.length).toBe(0)
  server.down = true
  await context.setOffline(true)
  await expect(notice(page)).toContainText('No signal')
  await expect(page.getByRole('button', { name: 'Finish shopping' })).toBeDisabled()
})

// Sinal que cai ou enfraquece no meio do uso.
const suggestion = (n: number, name: string): Suggestion => ({ productId: uuid(200 + n), name, category: 'pantry_staples', unit: 'unidade', reason: 'running_low' })
const openMenu = (page: Page, name: string) => page.getByRole('button', { name: `Actions for ${name}` }).click()
const finishButton = (page: Page) => page.getByRole('button', { name: 'Finish shopping' })
function gatePromise() {
  let release = () => undefined as void
  const promise = new Promise<void>((resolve) => { release = resolve })
  return { promise, release: () => release() }
}
async function confirmFinish(page: Page) {
  await finishButton(page).click()
  await page.getByRole('button', { name: 'Finish', exact: true }).click()
}

const signalActions: { name: string; run: (page: Page) => Promise<void> }[] = [
  { name: 'remove', run: async (page) => { await openMenu(page, 'Milk'); await page.getByRole('button', { name: 'Remove Milk from shopping list' }).click() } },
  { name: 'mark as fixed', run: async (page) => { await openMenu(page, 'Milk'); await page.getByRole('button', { name: 'Mark as fixed Milk' }).click() } },
  { name: 'finish', run: confirmFinish },
  { name: 'keep a suggestion', run: async (page) => page.getByRole('button', { name: 'Add Soap to the list' }).click() },
  { name: 'keep all suggestions', run: async (page) => page.getByRole('button', { name: 'Add all suggestions to the list' }).click() },
  { name: 'remove a suggestion', run: async (page) => page.getByRole('button', { name: 'Dismiss Soap from the suggestions' }).click() },
]
for (const action of signalActions) {
  test(`signal drops and the person taps "${action.name}": the list stays and can still be checked`, async ({ page }) => {
    const server = newServer([item(1, 'Milk'), item(2, 'Rice')], [item(4, 'Soap'), item(5, 'Salt')])
    server.suggestions = [suggestion(4, 'Soap'), suggestion(5, 'Salt')]
    await open(page, server)
    await page.getByRole('button', { name: /^Suggested \(\d+\)$/ }).click()
    await expect(page.getByRole('button', { name: 'Add Soap to the list' })).toBeVisible()
    server.down = true
    await action.run(page)
    await expect(notice(page)).toContainText('No signal')
    await expect(needed(page)).toContainText('Milk')
    await expect(page.getByText('Current state is unknown')).toHaveCount(0)
    await check(page, 'Rice').click()
    await expect(needed(page)).not.toContainText('Rice')
    await expect(notice(page)).toContainText('1 change to send')
  })
}

test('an action and the read after it that fail with 500 keep the list on the screen', async ({ page }) => {
  const server = newServer([item(1, 'Milk'), item(2, 'Rice')])
  await open(page, server)
  server.fail = { remove: 'error', list: 'error' }
  await signalActions[0].run(page)
  // Feature 085: a remoção não trava a tela; o item volta com a mensagem do nome.
  await expect(page.getByText('Could not remove "Milk". Tap Remove to try again.')).toBeVisible()
  await expect(needed(page)).toContainText('Milk')
  await expect(page.getByText('Current state is unknown')).toHaveCount(0)
})

test('C10: a removal without answer does not lock checking or adding, and gives up after 8 s', async ({ page }) => {
  test.setTimeout(60000)
  const server = newServer([item(1, 'Milk'), item(2, 'Rice')], [item(3, 'Beans')])
  await open(page, server)
  server.fail = { remove: 'hang', list: 'hang' }
  await signalActions[0].run(page)
  // C6 / R7: "Finalizar compra" fica desligado durante a remoção, com o motivo na faixa.
  await expect(finishButton(page)).toBeDisabled()
  await expect(notice(page)).toContainText('Wait for the removals to finish.')
  await check(page, 'Rice').click({ timeout: 2000 })
  await expect(needed(page)).not.toContainText('Rice')
  await chooseProduct(page.getByRole('combobox', { name: 'Product', exact: true }), 'beans')
  await expect(needed(page)).toContainText('Beans')
  await expect.poll(() => server.items.find((entry) => entry.name === 'Rice')?.status).toBe('completed')
  // A ação (8 s) e a leitura depois dela (8 s) desistem; com o servidor de volta tudo volta a funcionar.
  await expect(notice(page)).toContainText('No signal', { timeout: 20000 })
  await expect(needed(page)).toContainText('Milk')
  server.fail = {}
  await expect(finishButton(page)).toBeEnabled({ timeout: 20000 })
})

test('taps while finishing: the mark does not reach the new list and the added products enter it', async ({ page }) => {
  const server = newServer([item(1, 'Milk'), item(2, 'Rice', { fixed: true })], [item(3, 'Beans')])
  await open(page, server)
  const held = gatePromise()
  server.hold.finish = held.promise
  await confirmFinish(page)
  await expect.poll(() => server.log.includes('FINISH')).toBe(true)
  await check(page, 'Rice').click({ timeout: 2000 })
  const search = page.getByRole('combobox', { name: 'Product', exact: true })
  await chooseProduct(search, 'beans')
  // Milk está na lista que acaba de ser finalizada: escolhido agora, entra na nova.
  await chooseProduct(search, 'milk')
  held.release()
  await expect.poll(() => server.items.map((entry) => `${entry.name} ${entry.status}`).sort())
    .toEqual(['Beans necessary', 'Milk necessary', 'Rice necessary'])
  await expect.poll(async () => (await stored(page))?.queue.length).toBe(0)
  for (const name of ['Beans', 'Milk', 'Rice']) await expect(needed(page)).toContainText(name)
  expect(server.log.filter((line) => line.startsWith('PATCH'))).toEqual([])
})

test('a tap while finishing is kept and sent when the finish fails', async ({ page }) => {
  const server = newServer([item(1, 'Milk'), item(2, 'Rice', { fixed: true })])
  await open(page, server)
  const held = gatePromise()
  await page.route('**/families/me/shopping-list/finish', async (route) => {
    server.log.push('FINISH')
    await held.promise
    await route.fulfill({ status: 500, body: 'x' })
  })
  await confirmFinish(page)
  await expect.poll(() => server.log.includes('FINISH')).toBe(true)
  await check(page, 'Rice').click({ timeout: 2000 })
  held.release()
  await expect.poll(() => server.items.find((entry) => entry.name === 'Rice')?.status).toBe('completed')
  await expect(needed(page)).toContainText('Milk')
  await expect(needed(page)).not.toContainText('Rice')
})

test('finish done on the server but without answer: a tap in the meantime does not mark the new list', async ({ page }) => {
  test.setTimeout(60000)
  const server = newServer([item(1, 'Milk'), item(2, 'Rice', { fixed: true })])
  await open(page, server)
  server.hold.finish = new Promise(() => undefined)
  await confirmFinish(page)
  await expect.poll(() => server.log.includes('FINISH')).toBe(true)
  await check(page, 'Rice').click({ timeout: 2000 })
  await expect(needed(page)).not.toContainText('Milk', { timeout: 15000 })
  await expect.poll(async () => (await stored(page))?.queue.length).toBe(0)
  await expect(needed(page)).toContainText('Rice')
  expect(server.items).toMatchObject([{ name: 'Rice', status: 'necessary' }])
})

test('a tap sent while the list is read after an action is not undone by that older read', async ({ page }) => {
  const server = newServer([item(1, 'Milk'), item(2, 'Rice')], [item(4, 'Soap')])
  server.suggestions = [suggestion(4, 'Soap')]
  await open(page, server)
  await page.getByRole('button', { name: /^Suggested \(\d+\)$/ }).click()
  const held = gatePromise()
  server.hold.list = held.promise
  const reads = server.log.filter((line) => line === 'GET list').length
  await page.getByRole('button', { name: 'Add Soap to the list' }).click()
  await expect.poll(() => server.log.filter((line) => line === 'GET list').length).toBeGreaterThan(reads)
  await check(page, 'Milk').click({ timeout: 2000 })
  await expect.poll(async () => (await stored(page))?.queue.length).toBe(0)
  expect(server.items[0].status).toBe('completed')
  held.release()
  await expect(needed(page)).toContainText('Soap')
  await expect(needed(page)).not.toContainText('Milk')
})

test('a tap sent while the item is being marked as fixed is not undone by that answer', async ({ page }) => {
  const server = newServer([item(1, 'Milk'), item(2, 'Rice')])
  await open(page, server)
  const held = gatePromise()
  server.hold.fixed = held.promise
  await signalActions[1].run(page)
  await expect.poll(() => server.items[0].fixed).toBe(true)
  await check(page, 'Milk').click({ timeout: 2000 })
  await expect.poll(async () => (await stored(page))?.queue.length).toBe(0)
  held.release()
  await expect(finishButton(page)).toBeEnabled()
  await expect(needed(page)).not.toContainText('Milk')
  expect((await stored(page))?.items).toMatchObject([{ status: 'completed', fixed: true }, { status: 'necessary' }])
})

for (const failure of ['down', 'hang'] as const) {
  test(`session answers but the family does not (${failure}): the stored list opens and the app waits for the family`, async ({ page }) => {
    const server = newServer([item(1, 'Milk')])
    await open(page, server)
    await expect.poll(async () => (await stored(page))?.items?.length ?? -1).toBe(1)
    server.fail = { family: failure }
    await page.reload()
    await expect(needed(page)).toContainText('Milk', { timeout: 7000 })
    await expect(page).toHaveURL(/#shopping-list\/list$/)
    // A sessão responde na nova checagem, mas sem a família o app continua no modo sem sinal.
    const checked = page.waitForRequest('**/families/me')
    await back(page)
    await checked
    await page.waitForTimeout(500)
    await expect(needed(page)).toContainText('Milk')
    await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Pantry', exact: true }).click()
    await expect(page.getByText('needs internet')).toBeVisible()
    server.fail = {}
    await expect(page.getByText('needs internet')).toHaveCount(0, { timeout: 15000 })
    await expect(page.getByRole('heading', { name: 'Pantry', level: 1 })).toBeVisible()
  })
}

test('nothing stored and a session that takes more than 4 s: the app waits instead of asking to sign in', async ({ page }) => {
  const server = newServer([item(1, 'Milk')])
  const held = gatePromise()
  server.hold.me = held.promise
  await page.setViewportSize({ width: 360, height: 740 })
  await mock(page, server)
  await page.goto('/')
  await page.waitForTimeout(5000)
  await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toHaveCount(0)
  held.release()
  await expect(page.getByRole('navigation', { name: 'Main navigation' })).toBeVisible()
})

for (const theme of ['light', 'dark'] as const) {
  test(`the notice and the list fit in 360 px (${theme})`, async ({ page }) => {
    const server = newServer([item(1, 'Milk'), item(2, 'Rice', { status: 'completed' })], [item(3, 'Beans')])
    await open(page, server, theme)
    await reopenWithoutSignal(page, server)
    await check(page, 'Milk').click()
    await expect(notice(page)).toContainText('1 change to send')
    expect(await noHorizontalScroll(page)).toBe(true)
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme)
  })
}

// Feature 085: remoção confiável.
const removeButton = (page: Page, name: string) => page.getByRole('button', { name: `Remove ${name} from shopping list` })
async function removeItemNamed(page: Page, name: string) {
  await openMenu(page, name)
  await removeButton(page, name).click()
}
const fourItems = () => newServer([item(1, 'Milk'), item(2, 'Rice'), item(3, 'Beans'), item(4, 'Soap')])

for (const mode of ['normal', 'slow', '409'] as const) {
  test(`085: four removals in a row leave the list empty without errors (${mode})`, async ({ page }) => {
    const server = fourItems()
    if (mode === 'slow') server.removeDelayMs = 1000
    if (mode === '409') server.removeStatus = 409
    await open(page, server)
    for (const name of ['Milk', 'Rice', 'Beans', 'Soap']) {
      await removeItemNamed(page, name)
      await expect(page.getByRole('button', { name, exact: true })).toHaveCount(0)
    }
    await expect(page.getByText('No shopping list items yet.')).toBeVisible()
    await expect(page.getByText('Could not remove')).toHaveCount(0)
    await expect(page.getByText("We don't know if it was saved")).toHaveCount(0)
    await expect.poll(() => server.log.filter((line) => line.startsWith('DELETE')).length).toBe(4)
  })
}

test('085: removals leave without waiting for the previous answer', async ({ page }) => {
  const server = fourItems()
  const held = gatePromise()
  server.hold.remove = held.promise
  await open(page, server)
  await removeItemNamed(page, 'Milk')
  await removeItemNamed(page, 'Rice')
  // Os dois pedidos saíram com a resposta do primeiro ainda retida.
  await expect.poll(() => server.log.filter((line) => line.startsWith('DELETE')).length).toBe(2)
  held.release()
})

test('085: in slow mode the four DELETE leave before the first answer', async ({ page }) => {
  const server = fourItems()
  server.removeDelayMs = 1000
  await open(page, server)
  const started = Date.now()
  for (const name of ['Milk', 'Rice', 'Beans', 'Soap']) await removeItemNamed(page, name)
  await expect.poll(() => server.log.filter((line) => line.startsWith('DELETE')).length, { timeout: 3000 }).toBe(4)
  expect(Date.now() - started).toBeLessThan(3500)
})

test('085: a read started before another DELETE ends does not bring the removed item back', async ({ page }) => {
  const server = fourItems()
  await open(page, server)
  const held = gatePromise()
  server.hold.list = held.promise
  server.fail = { remove: 'error' }
  await removeItemNamed(page, 'Milk')
  await expect.poll(() => server.log.filter((line) => line === 'GET list').length).toBeGreaterThan(1)
  server.fail = {}
  server.hold.remove = undefined
  await removeItemNamed(page, 'Rice')
  await expect.poll(() => server.log.filter((line) => line.startsWith('DELETE')).length).toBe(1)
  held.release()
  await expect(page.getByRole('button', { name: 'Rice', exact: true })).toHaveCount(0)
})

test('085: while a removal waits, the other remove buttons stay on and Fixed and Finish are off with the reason', async ({ page }) => {
  const server = fourItems()
  const held = gatePromise()
  server.hold.remove = held.promise
  await open(page, server)
  await removeItemNamed(page, 'Milk')
  await openMenu(page, 'Rice')
  await expect(removeButton(page, 'Rice')).toBeEnabled()
  await expect(page.getByRole('button', { name: 'Mark as fixed Rice' })).toBeDisabled()
  await expect(finishButton(page)).toBeDisabled()
  await expect(notice(page)).toContainText('Wait for the removals to finish.')
  await expect(page.getByRole('button', { name: 'Mark as fixed Rice' })).toHaveAttribute('aria-describedby', 'shopping-offline-notice')
  await expect(finishButton(page)).toHaveAttribute('aria-describedby', 'shopping-offline-notice')
  held.release()
  await expect(finishButton(page)).toBeEnabled()
  await expect(page.getByRole('button', { name: 'Mark as fixed Rice' })).toBeEnabled()
})

for (const failure of ['error', 'down'] as const) {
  test(`085: a removal that fails (${failure}) brings the item back with its name in the message`, async ({ page }) => {
    const server = fourItems()
    await open(page, server)
    server.fail = { remove: failure }
    await removeItemNamed(page, 'Milk')
    await expect(needed(page)).toContainText('Milk')
    await expect(page.getByText('Could not remove "Milk". Tap Remove to try again.')).toBeVisible()
  })
}

test('085: a failed removal whose read shows the item gone ends without error', async ({ page }) => {
  const server = fourItems()
  await open(page, server)
  server.fail = { remove: 'error' }
  const original = server.items.slice()
  server.items = original.filter((entry) => entry.name !== 'Milk')
  await removeItemNamed(page, 'Milk')
  await expect(needed(page)).not.toContainText('Milk')
  await expect(page.getByText('Could not remove')).toHaveCount(0)
})

for (const status of [401, 403] as const) {
  test(`085: a removal answered with ${status} brings the item back and asks to sign in again`, async ({ page }) => {
    const server = fourItems()
    await open(page, server)
    server.removeStatus = status
    await removeItemNamed(page, 'Milk')
    await expect(needed(page)).toContainText('Milk')
    await expect(page.getByText(/sign in again/i).first()).toBeVisible()
    await expect(page.getByText('Tap Remove to try again')).toHaveCount(0)
  })
}

test('085: fixing an item that is already gone (409) takes it off without error', async ({ page }) => {
  const server = fourItems()
  await open(page, server)
  server.items = server.items.filter((entry) => entry.name !== 'Milk')
  await openMenu(page, 'Milk')
  await page.getByRole('button', { name: 'Mark as fixed Milk' }).click()
  await expect(needed(page)).not.toContainText('Milk')
  await expect(page.getByText('Item not found.')).toHaveCount(0)
})

test('085: a removed product does not come back in Suggested until the purchase is finished', async ({ page }) => {
  const server = newServer([item(1, 'Milk'), item(2, 'Rice')])
  server.suggestions = [suggestion(1, 'Milk')]
  await open(page, server)
  await removeItemNamed(page, 'Milk')
  await expect(needed(page)).not.toContainText('Milk')
  await expect(page.getByRole('button', { name: 'Add Milk to the list' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: /^Suggested \(\d+\)$/ })).toHaveCount(0)
  await confirmFinish(page)
  await expect.poll(() => server.log.includes('FINISH')).toBe(true)
  await expect(page.getByRole('button', { name: /^Suggested \(1\)$/ })).toBeVisible()
})

test('085: the automatic read in the middle of removals does not bring the item back', async ({ page }) => {
  const server = fourItems()
  const held = gatePromise()
  server.hold.remove = held.promise
  await open(page, server)
  await removeItemNamed(page, 'Milk')
  const readsBefore = server.log.filter((line) => line === 'GET list').length
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  await page.waitForTimeout(500)
  // A leitura automática pode rodar, mas o item escondido não volta.
  expect(server.log.filter((line) => line === 'GET list').length).toBeGreaterThan(readsBefore)
  await expect(needed(page)).not.toContainText('Milk')
  held.release()
  await expect(needed(page)).not.toContainText('Milk')
  await expect(page.getByText('Could not remove')).toHaveCount(0)
})
