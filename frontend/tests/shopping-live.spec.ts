import { expect, test, type Page } from '@playwright/test'
import { openShopping } from './helpers'

// Feature 076: atualização periódica da lista. Uma página com relógio simulado e um servidor simulado; o que "a outra sessão" faz é alterar o estado do servidor.
type Item = { id: string; productId: string; name: string; category: string; unit: string; status: 'necessary' | 'completed'; fixed: boolean }
const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const item = (n: number, name: string, extra: Partial<Item> = {}): Item => ({
  id: uuid(100 + n), productId: uuid(200 + n), name, category: 'pantry_staples', unit: 'unidade', status: 'necessary', fixed: false, ...extra,
})

type Server = { items: Item[]; extra: Item[]; suggestions: { productId: string; name: string }[]; listCalls: number; suggestionCalls: number; listStatus: number; suggestionStatus: number; delayList: Promise<void> | null }
const newServer = (items: Item[]): Server => ({ items, extra: [], suggestions: [], listCalls: 0, suggestionCalls: 0, listStatus: 200, suggestionStatus: 200, delayList: null })

async function mock(page: Page, server: Server) {
  await page.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (r) => r.fulfill({ json: { id: 'user', email: 'person@example.com' } }))
  await page.route('**/families/me', (r) => r.fulfill({ json: { id: 'family', name: 'Family' } }))
  await page.route('**/families/me/members', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/products', (r) => r.fulfill({ json: [...server.items, ...server.extra].map(({ id, name, category, unit, productId }) => ({ id: productId, name, category, unit })) }))
  await page.route('**/families/me/shopping-list/suggestions', (r) => {
    server.suggestionCalls += 1
    return server.suggestionStatus === 200 ? r.fulfill({ json: server.suggestions }) : r.fulfill({ status: server.suggestionStatus, body: 'x' })
  })
  await page.route('**/families/me/shopping-list', async (r) => {
    if (r.request().method() !== 'GET') return r.fulfill({ status: 500, body: 'x' })
    server.listCalls += 1
    if (server.delayList) await server.delayList
    return server.listStatus === 200 ? r.fulfill({ json: server.items }) : r.fulfill({ status: server.listStatus, body: 'x' })
  })
  await page.route('**/families/me/shopping-list/items', (r) => {
    const body = r.request().postDataJSON() as { productId: string }
    const product = server.extra.find((entry) => entry.productId === body.productId)!
    const created = { ...product, id: uuid(900) }
    server.items.push(created)
    return r.fulfill({ status: 201, json: created })
  })
  await page.route('**/families/me/shopping-list/items/*/status', async (r) => {
    const id = r.request().url().split('/items/')[1].split('/')[0]
    const body = r.request().postDataJSON() as { status: 'necessary' | 'completed' }
    const found = server.items.find((entry) => entry.id === id)!
    found.status = body.status
    return r.fulfill({ json: found })
  })
}

async function open(page: Page, server: Server) {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.clock.install({ time: new Date('2026-12-12T12:00:00Z') })
  await mock(page, server)
  await page.goto('/')
  await openShopping(page, 'Shopping list')
  await expect(page.getByRole('region', { name: 'Needed items' })).toBeVisible()
}

const needed = (page: Page) => page.getByRole('region', { name: 'Needed items' })

test('a change made in another session appears within 12 seconds without any action', async ({ page }) => {
  const server = newServer([item(1, 'Milk')])
  await open(page, server)
  await expect(needed(page)).toContainText('Milk')
  server.items.push(item(2, 'Rice'))
  await page.clock.runFor(11000)
  await expect(needed(page)).toContainText('Rice')
  server.items[0].status = 'completed'
  await page.clock.runFor(10000)
  await expect(needed(page)).not.toContainText('Milk')
  server.items = server.items.filter((entry) => entry.name !== 'Rice')
  await page.clock.runFor(10000)
  await expect(needed(page)).not.toContainText('Rice')
})

test('an open menu, the finish confirmation and the search text survive an update', async ({ page }) => {
  const server = newServer([item(1, 'Milk')])
  await open(page, server)
  await page.getByRole('button', { name: 'Actions for Milk' }).click()
  await page.getByRole('button', { name: 'Finish shopping' }).click()
  await page.getByRole('combobox').fill('zz')
  server.items.push(item(2, 'Rice'))
  await page.clock.runFor(10500)
  await expect(needed(page)).toContainText('Rice')
  await expect(page.locator(`#item-menu-${item(1, 'Milk').id}`)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Keep shopping' })).toBeVisible()
  await expect(page.getByRole('combobox')).toHaveValue('zz')
})

test('updates keep the position of items already on screen', async ({ page }) => {
  const server = newServer([item(1, 'Milk'), item(2, 'Rice')])
  await open(page, server)
  server.items = [item(2, 'Rice'), item(3, 'Beans'), item(1, 'Milk', { fixed: true })]
  await page.clock.runFor(10500)
  await expect(needed(page)).toContainText('Beans')
  const names = await needed(page).locator('.shopping-row-name').allTextContents()
  expect(names).toEqual(['Milk', 'Rice', 'Beans'])
})

test('does not poll with the tab hidden and polls again as soon as it is visible', async ({ page }) => {
  const server = newServer([item(1, 'Milk')])
  await open(page, server)
  const before = server.listCalls
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await page.clock.runFor(60000)
  expect(server.listCalls).toBe(before)
  server.items.push(item(2, 'Rice'))
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await expect(needed(page)).toContainText('Rice')
})

test('stops after 10 minutes without activity, near 60 calls, and resumes at the first touch', async ({ page }) => {
  const server = newServer([item(1, 'Milk')])
  await open(page, server)
  // A rolagem suave da abertura conta como atividade: espera terminar para o relógio simulado não a esticar.
  await page.waitForTimeout(1000)
  const before = server.listCalls
  // Cada passo espera a resposta de verdade: o relógio simulado não espera a rede.
  for (let step = 0; step < 90; step += 1) {
    await page.clock.runFor(10000)
    await page.waitForTimeout(25)
  }
  expect(server.listCalls - before).toBeLessThanOrEqual(62)
  expect(server.listCalls - before).toBeGreaterThanOrEqual(55)
  server.items.push(item(2, 'Rice'))
  await page.mouse.click(5, 5)
  await expect(needed(page)).toContainText('Rice')
})

test('network failure shows no message, including suggestions, and the list recovers later', async ({ page }) => {
  const server = newServer([item(1, 'Milk')])
  await open(page, server)
  server.listStatus = 500
  server.suggestionStatus = 500
  server.items.push(item(2, 'Rice'))
  await page.clock.runFor(30000)
  await expect(page.getByRole('alert')).toHaveCount(0)
  await expect(needed(page)).toContainText('Milk')
  await expect(needed(page)).not.toContainText('Rice')
  server.listStatus = 200
  await page.clock.runFor(10500)
  await expect(needed(page)).toContainText('Rice')
})

test('a silent suggestions failure after a change shows no error', async ({ page }) => {
  const server = newServer([item(1, 'Milk')])
  await open(page, server)
  server.suggestionStatus = 500
  server.items.push(item(2, 'Rice'))
  await page.clock.runFor(10500)
  await expect(needed(page)).toContainText('Rice')
  await expect(page.getByText('Could not load', { exact: false })).toHaveCount(0)
})

test('suggestions are only reread when the list changes', async ({ page }) => {
  const server = newServer([item(1, 'Milk')])
  await open(page, server)
  const before = server.suggestionCalls
  await page.clock.runFor(35000)
  expect(server.suggestionCalls).toBe(before)
  server.items.push(item(2, 'Rice'))
  await page.clock.runFor(10500)
  await expect(needed(page)).toContainText('Rice')
  await expect.poll(() => server.suggestionCalls).toBe(before + 1)
})

test('recovers after a failed first load', async ({ page }) => {
  const server = newServer([item(1, 'Milk')])
  server.listStatus = 500
  await page.setViewportSize({ width: 360, height: 740 })
  await page.clock.install({ time: new Date('2026-12-12T12:00:00Z') })
  await mock(page, server)
  await page.goto('/')
  await openShopping(page, 'Shopping list')
  await expect(page.getByRole('alert').first()).toBeVisible()
  server.listStatus = 200
  await page.clock.runFor(10500)
  await expect(needed(page)).toContainText('Milk')
  await expect(page.getByRole('alert')).toHaveCount(0)
})

test('401 stops the polling and shows the sign-in message', async ({ page }) => {
  const server = newServer([item(1, 'Milk')])
  await open(page, server)
  server.listStatus = 401
  await page.clock.runFor(10500)
  await expect(page.getByRole('alert').first()).toBeVisible()
  const calls = server.listCalls
  await page.clock.runFor(60000)
  expect(server.listCalls).toBe(calls)
})

test('a response that arrives after a mutation is discarded', async ({ page }) => {
  const server = newServer([item(1, 'Milk')])
  await open(page, server)
  let release!: () => void
  server.delayList = new Promise<void>((resolve) => { release = resolve })
  const stale = [item(1, 'Milk')]
  await page.clock.runFor(10500)
  await expect.poll(() => server.listCalls).toBeGreaterThan(1)
  await page.getByRole('checkbox', { name: /Milk/ }).click()
  await expect(page.getByRole('region', { name: 'Completed items' })).toContainText('Completed (1)')
  server.items = stale
  release()
  server.delayList = null
  await page.clock.runFor(100)
  await expect(page.getByRole('button', { name: 'Completed (1)' })).toBeVisible()
})

test('no polling outside the shopping list screen', async ({ page }) => {
  const server = newServer([item(1, 'Milk')])
  await open(page, server)
  await page.getByRole('link', { name: 'Back to Shopping' }).click()
  await expect(page.getByRole('navigation', { name: 'Shopping sections' })).toBeVisible()
  const before = server.listCalls
  await page.clock.runFor(60000)
  expect(server.listCalls).toBe(before)
})

const setVisibility = (page: Page, state: 'hidden' | 'visible') => page.evaluate((value) => {
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => value })
  document.dispatchEvent(new Event('visibilitychange'))
}, state)

test('coming back to the tab after more than 10 minutes hidden polls at once', async ({ page }) => {
  const server = newServer([item(1, 'Milk')])
  await open(page, server)
  await setVisibility(page, 'hidden')
  await page.clock.runFor(15 * 60000)
  server.items.push(item(2, 'Rice'))
  await setVisibility(page, 'visible')
  await expect(needed(page)).toContainText('Rice')
  server.items.push(item(3, 'Beans'))
  await page.clock.runFor(10500)
  await expect(needed(page)).toContainText('Beans')
})

test('the finish confirmation closes when the list empties and a new item shows up', async ({ page }) => {
  const server = newServer([item(1, 'Milk')])
  await open(page, server)
  await page.getByRole('button', { name: 'Finish shopping' }).click()
  await expect(page.getByRole('button', { name: 'Keep shopping' })).toBeVisible()
  server.items = []
  await page.clock.runFor(10500)
  await expect(page.getByRole('button', { name: 'Keep shopping' })).toHaveCount(0)
  server.items = [item(2, 'Rice')]
  await page.clock.runFor(10500)
  await expect(needed(page)).toContainText('Rice')
  await expect(page.getByRole('button', { name: 'Finish shopping' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Keep shopping' })).toHaveCount(0)
})

/** Prende as próximas leituras da lista sem resposta, como num sinal fraco; devolve a função que solta o servidor. */
function hangList(server: Server) {
  let release!: () => void
  server.delayList = new Promise<void>((resolve) => { release = resolve })
  return () => { release(); server.delayList = null }
}

test('only one request at a time: a response within 8 seconds is used and nothing is sent before it', async ({ page }) => {
  const server = newServer([item(1, 'Milk')])
  await open(page, server)
  const release = hangList(server)
  const before = server.listCalls
  await page.clock.runFor(10500)
  await expect.poll(() => server.listCalls).toBe(before + 1)
  await page.clock.runFor(6000)
  expect(server.listCalls).toBe(before + 1)
  server.items.push(item(2, 'Rice'))
  release()
  await expect(needed(page)).toContainText('Rice')
  expect(server.listCalls).toBe(before + 1)
})

test('a request without an answer is dropped after 8 seconds and the next one updates the list', async ({ page }) => {
  const server = newServer([item(1, 'Milk')])
  await open(page, server)
  hangList(server)
  const before = server.listCalls
  await page.clock.runFor(10500)
  await expect.poll(() => server.listCalls).toBe(before + 1)
  server.delayList = null
  server.items.push(item(2, 'Rice'))
  await page.clock.runFor(10500)
  await expect(needed(page)).toContainText('Rice')
  expect(server.listCalls).toBe(before + 2)
  await expect(page.getByRole('alert')).toHaveCount(0)
})

test('coming back to the tab with a request stuck polls at once and ignores the old answer', async ({ page }) => {
  const server = newServer([item(1, 'Milk')])
  await open(page, server)
  const release = hangList(server)
  const before = server.listCalls
  await page.clock.runFor(10500)
  await expect.poll(() => server.listCalls).toBe(before + 1)
  await setVisibility(page, 'hidden')
  server.delayList = null
  server.items = [item(1, 'Milk'), item(2, 'Rice')]
  // Sem avançar o relógio: a consulta nova sai pela volta à aba, não pelo limite de 8 s nem pelo ciclo.
  await setVisibility(page, 'visible')
  await expect(needed(page)).toContainText('Rice')
  expect(server.listCalls).toBe(before + 2)
  release()
  await page.clock.runFor(100)
  await expect(needed(page)).toContainText('Rice')
})

test('what one session marks shows up in another session of the same family', async ({ browser, baseURL }) => {
  const server = newServer([item(1, 'Milk'), item(2, 'Rice')])
  const storageState = { cookies: [], origins: [{ origin: baseURL!, localStorage: [{ name: 'oraculum.language', value: 'en' }] }] }
  const contexts = await Promise.all([browser.newContext({ baseURL, storageState }), browser.newContext({ baseURL, storageState })])
  const [first, second] = await Promise.all(contexts.map((context) => context.newPage()))
  await open(first, server)
  await open(second, server)
  await first.getByRole('checkbox', { name: /Milk/ }).click()
  await expect(first.getByRole('button', { name: 'Completed (1)' })).toBeVisible()
  await expect(needed(second)).toContainText('Milk')
  await second.clock.runFor(10500)
  await expect(second.getByRole('button', { name: 'Completed (1)' })).toBeVisible()
  await expect(needed(second)).not.toContainText('Milk')
  await Promise.all(contexts.map((context) => context.close()))
})

async function pauseThenResume(page: Page, act: () => Promise<void>) {
  const server = newServer([item(1, 'Milk')])
  await open(page, server)
  for (let step = 0; step < 66; step += 1) {
    await page.clock.runFor(10000)
    await page.waitForTimeout(15)
  }
  const stopped = server.listCalls
  await page.clock.runFor(30000)
  expect(server.listCalls).toBe(stopped)
  server.items.push(item(2, 'Rice'))
  await act()
  await expect(needed(page)).toContainText('Rice')
}

test('keydown counts as activity and resumes polling after the pause', async ({ page }) => {
  await pauseThenResume(page, () => page.keyboard.press('Shift'))
})

test('scroll counts as activity and resumes polling without moving the page', async ({ page }) => {
  await pauseThenResume(page, () => page.evaluate(() => {
    document.body.style.minHeight = '3000px'
    window.scrollTo(0, 300)
  }))
  expect(await page.evaluate(() => window.scrollY)).toBe(300)
})

test('a fixed mark made in the other session shows up and the server order does not move items on screen', async ({ page }) => {
  const server = newServer([item(1, 'Milk'), item(2, 'Rice')])
  await open(page, server)
  server.items = [item(2, 'Rice'), item(1, 'Milk', { fixed: true })]
  await page.clock.runFor(10500)
  await page.getByRole('button', { name: 'Actions for Milk' }).click()
  await expect(page.getByRole('button', { name: 'Remove fixed mark from Milk' })).toBeVisible()
  expect(await needed(page).locator('.shopping-row-name').allTextContents()).toEqual(['Milk', 'Rice'])
  server.items = [item(1, 'Milk', { fixed: true })]
  await page.clock.runFor(10500)
  await expect(needed(page)).not.toContainText('Rice')
  await expect(needed(page)).toContainText('Milk')
})

test('finishing shopping in the other session shows the new cycle without any action', async ({ page }) => {
  const server = newServer([item(1, 'Milk', { status: 'completed' }), item(2, 'Rice', { fixed: true, status: 'completed' }), item(3, 'Beans')])
  await open(page, server)
  await expect(page.getByRole('button', { name: 'Completed (2)' })).toBeVisible()
  server.items = [item(2, 'Rice', { fixed: true })]
  await page.clock.runFor(10500)
  await expect(needed(page)).toContainText('Rice')
  await expect(needed(page)).not.toContainText('Beans')
  await expect(page.getByRole('button', { name: /Completed \(/ })).toHaveCount(0)
})

test('an item added here keeps its place after an update that lists it in another order', async ({ page }) => {
  const server = newServer([item(1, 'Milk'), item(2, 'Rice')])
  server.extra = [item(3, 'Beans')]
  await open(page, server)
  const box = page.getByRole('combobox', { name: 'Product', exact: true })
  await box.fill('beans')
  await page.getByRole('option').first().click()
  await expect(needed(page)).toContainText('Beans')
  expect(await needed(page).locator('.shopping-row-name').allTextContents()).toEqual(['Milk', 'Rice', 'Beans'])
  server.items = [{ ...item(3, 'Beans'), id: uuid(900) }, item(2, 'Rice'), item(1, 'Milk'), item(4, 'Salt')]
  await page.clock.runFor(10500)
  await expect(needed(page)).toContainText('Salt')
  expect(await needed(page).locator('.shopping-row-name').allTextContents()).toEqual(['Milk', 'Rice', 'Beans', 'Salt'])
})
