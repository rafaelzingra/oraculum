import { expect, test, type Page, type Route } from '@playwright/test'
import { openShopping } from './helpers'

test.use({ viewport: { width: 360, height: 740 } })

type Suggestion = { productId: string; name: string; category: string; unit: string; reason: string }

const id = (n: number) => `00000000-0000-4000-8000-0000000002${String(n).padStart(2, '0')}`
const suggestion = (n: number, name: string, reason: string): Suggestion => (
  { productId: id(n), name, category: 'pantry_staples', unit: 'quilograma', reason })
const rice = suggestion(1, 'Rice', 'out_of_stock')
const beans = suggestion(2, 'Beans', 'running_low')

type State = { suggestions: Suggestion[]; listItems: unknown[]; puts: string[]; posts: unknown[]; reads: number }
type Options = {
  stored?: unknown[]
  language?: string
  listRoute?: (route: Route, state: State) => Promise<void> | void
  listItems?: unknown[]
  listStatus?: number
  suggestionsRoute?: (route: Route, state: State) => Promise<void> | void
  put?: (route: Route, state: State) => Promise<void> | void
  post?: (route: Route, state: State) => Promise<void> | void
}

async function setup(page: Page, suggestions: Suggestion[], options: Options = {}): Promise<State> {
  const state: State = { suggestions: structuredClone(suggestions), listItems: options.listItems ?? [], puts: [], posts: [], reads: 0 }
  const products = suggestions.map((s) => ({ id: s.productId, name: s.name, category: s.category, unit: s.unit }))
  await page.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (r) => r.fulfill({ json: { id: 'user', email: 'person@example.com' } }))
  await page.route('**/families/me', (r) => r.fulfill({ json: { id: 'family', name: 'Family' } }))
  await page.route('**/families/me/members', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/products', (r) => r.fulfill({ json: products }))
  await page.route('**/families/me/stores', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/purchases', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list', (r) => options.listRoute ? options.listRoute(r, state) : options.listStatus ? r.fulfill({ status: options.listStatus, body: 'x' }) : r.fulfill({ json: state.listItems }))
  await page.route('**/families/me/shopping-list/items', (r) => {
    state.posts.push(r.request().postDataJSON())
    if (options.post) return options.post(r, state)
    const productId = (r.request().postDataJSON() as { productId: string }).productId
    const product = products.find((p) => p.id === productId)!
    const item = { ...product, id: `10000000-0000-4000-8000-0000000002${productId.slice(-2)}`, productId, status: 'necessary', fixed: false }
    state.listItems = [...state.listItems, item]
    state.suggestions = state.suggestions.filter((s) => s.productId !== productId)
    return r.fulfill({ status: 201, json: item })
  })
  await page.route('**/families/me/shopping-list/suggestions', (r) => {
    state.reads += 1
    return options.suggestionsRoute ? options.suggestionsRoute(r, state) : r.fulfill({ json: state.suggestions })
  })
  await page.route('**/families/me/shopping-list/suggestions/*/dismissal', (r) => {
    const productId = r.request().url().split('/suggestions/')[1].split('/')[0]
    state.puts.push(productId)
    if (options.put) return options.put(r, state)
    state.suggestions = state.suggestions.filter((s) => s.productId !== productId)
    return r.fulfill({ status: 204 })
  })
  if (options.stored) {
    await page.addInitScript((items) => window.localStorage.setItem('oraculum.offline.v1', JSON.stringify({
      version: 1, userId: 'user', email: 'person@example.com', familyId: 'family', items, products: [], cycle: null, queue: [],
    })), options.stored)
  }
  if (options.language) {
    await page.addInitScript((language) => window.localStorage.setItem('oraculum.language', language), options.language)
    await page.goto('/#shopping-list/list')
    return state
  }
  await page.goto('/')
  await openShopping(page, 'Shopping list')
  return state
}

const section = (page: Page) => page.getByRole('region', { name: 'Suggested items' })
const noHorizontalScroll = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)

test('shows suggested items as rows with the note and only the name', async ({ page }) => {
  await setup(page, [rice, beans])
  await expect(section(page).getByRole('heading', { name: 'Suggested (2)' })).toBeVisible()
  await expect(section(page).getByText('Suggested from your purchases and pantry. It can be wrong.')).toBeVisible()
  const items = section(page).getByRole('listitem')
  await expect(items).toHaveCount(2)
  await expect(items.nth(0)).toHaveText(/^Rice\s*Add\s*Dismiss$/)
  await expect(items.nth(1)).toHaveText('BeansAddDismiss')
  expect(await noHorizontalScroll(page)).toBe(true)
})

test('Keep adds the item to the list and reloads list and suggestions', async ({ page }) => {
  const state = await setup(page, [rice, beans])
  const keep = page.getByRole('button', { name: 'Add Rice to the list' })
  expect((await keep.boundingBox())!.height).toBeGreaterThanOrEqual(44)
  await keep.click()
  await expect(page.getByText('Item is on the shopping list.')).toBeVisible()
  const needed = page.getByRole('region', { name: 'Needed items' })
  await expect(needed.getByText('Rice')).toBeVisible()
  await expect(section(page).getByRole('listitem')).toHaveCount(1)
  await expect(section(page)).not.toContainText('Rice')
  expect(state.posts).toEqual([{ productId: id(1) }])
  expect(state.reads).toBeGreaterThanOrEqual(2)
  expect(await noHorizontalScroll(page)).toBe(true)
})

test('shows the recurring suggestion and "Keep all" only with two or more suggestions', async ({ page }) => {
  await setup(page, [rice, suggestion(3, 'Milk', 'recurring')])
  await expect(section(page).getByText('Suggested from your purchases and pantry. It can be wrong.')).toBeVisible()
  const keepAll = page.getByRole('button', { name: 'Add all suggestions to the list' })
  expect((await keepAll.boundingBox())!.height).toBeGreaterThanOrEqual(44)
  expect(await noHorizontalScroll(page)).toBe(true)
  await page.getByRole('button', { name: 'Dismiss Rice from the suggestions' }).click()
  await expect(section(page).getByRole('listitem')).toHaveCount(1)
  await expect(keepAll).toHaveCount(0)
})

test('"Keep all" adds every suggestion in sequence and the section disappears', async ({ page }) => {
  const state = await setup(page, [rice, beans, suggestion(3, 'Milk', 'recurring')])
  await page.getByRole('button', { name: 'Add all suggestions to the list' }).click()
  const needed = page.getByRole('region', { name: 'Needed items' })
  await expect(needed.getByText('Milk')).toBeVisible()
  await expect(section(page)).toHaveCount(0)
  expect(state.posts).toEqual([{ productId: id(1) }, { productId: id(2) }, { productId: id(3) }])
})

test('"Keep all" shows the error when one add fails and still reloads the rest', async ({ page }) => {
  const state = await setup(page, [rice, beans, suggestion(3, 'Milk', 'recurring')], {
    post: (route, current) => {
      const productId = (route.request().postDataJSON() as { productId: string }).productId
      if (productId === id(2)) return route.fulfill({ status: 500, json: { code: 'INTERNAL_ERROR' } })
      current.suggestions = current.suggestions.filter((s) => s.productId !== productId)
      const item = { id: `10000000-0000-4000-8000-0000000002${productId.slice(-2)}`, productId,
        name: productId === id(1) ? 'Rice' : 'Milk', category: 'pantry_staples', unit: 'quilograma', status: 'necessary', fixed: false }
      current.listItems = [...current.listItems, item]
      return route.fulfill({ status: 201, json: item })
    },
  })
  await page.getByRole('button', { name: 'Add all suggestions to the list' }).click()
  await expect(page.getByRole('alert').or(page.locator('[role="status"]')).first()).toBeVisible()
  await expect(section(page).getByRole('listitem')).toHaveCount(1)
  await expect(section(page)).toContainText('Beans')
  expect(state.posts).toHaveLength(3)
})

const listed = (n: number, name: string) => ({ id: id(50 + n), productId: id(50 + n), name, category: 'pantry_staples', unit: 'quilograma', status: 'necessary', fixed: false })
const toggle = (page: Page) => section(page).getByRole('button', { name: /^Suggested \(\d+\)$/ })

test('with items on the list the suggestions start collapsed and the toggle opens them', async ({ page }) => {
  await setup(page, [rice, beans], { listItems: [listed(1, 'Milk')] })
  await expect(toggle(page)).toHaveText(/Suggested \(2\)/)
  await expect(toggle(page)).toHaveAttribute('aria-expanded', 'false')
  await expect(section(page).getByRole('listitem')).toHaveCount(0)
  await expect(page.getByRole('progressbar').or(page.getByText('Milk')).first()).toBeVisible()
  await toggle(page).click()
  await expect(toggle(page)).toHaveAttribute('aria-expanded', 'true')
  await expect(section(page).getByRole('listitem')).toHaveCount(2)
  expect(await noHorizontalScroll(page)).toBe(true)
  await page.getByRole('button', { name: 'Dismiss Rice from the suggestions' }).click()
  await expect(section(page).getByRole('listitem')).toHaveCount(1)
  await expect(toggle(page)).toHaveText(/Suggested \(1\)/)
  await expect(toggle(page)).toHaveAttribute('aria-expanded', 'true')
})

test('with an empty list the suggestions open on their own', async ({ page }) => {
  await setup(page, [rice, beans])
  await expect(toggle(page)).toHaveAttribute('aria-expanded', 'true')
  await expect(section(page).getByRole('listitem')).toHaveCount(2)
})

test('a list that failed to load keeps the suggestions collapsed', async ({ page }) => {
  await setup(page, [rice, beans], { listStatus: 500 })
  await expect(toggle(page)).toHaveAttribute('aria-expanded', 'false')
})

const seven = ['Rice', 'Beans', 'Milk', 'Salt', 'Soap', 'Oil', 'Sugar'].map((name, index) => suggestion(index + 1, name, 'running_low'))
const fifteen = Array.from({ length: 15 }, (_, index) => listed(index + 1, `Item ${index + 1}`))

for (const [width, height] of [[360, 640], [1440, 900]]) {
  test(`with 7 suggestions and 15 items the field, the progress and the first item show without scrolling at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await setup(page, seven, { listItems: fifteen })
    await expect(toggle(page)).toHaveText(/Suggested \(7\)/)
    for (const locator of [page.getByRole('combobox', { name: 'Product', exact: true }), page.getByRole('progressbar').first(), page.getByText('Item 1', { exact: true })]) {
      const box = (await locator.boundingBox())!
      expect(box.y + box.height).toBeLessThanOrEqual(height)
    }
    expect(await noHorizontalScroll(page)).toBe(true)
  })
}

test('in Portuguese the row and the buttons use the new texts', async ({ page }) => {
  await setup(page, [rice, beans], { language: 'pt' })
  await expect(page.getByRole('button', { name: 'Sugeridos (2)' })).toHaveAttribute('aria-expanded', 'true')
  await expect(page.getByRole('button', { name: 'Adicionar Rice à lista' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Adicionar todas as sugestões à lista' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Dispensar Rice das sugestões' })).toBeVisible()
})

test('a stored empty list opens the suggestions and the later server answer with items does not close them', async ({ page }) => {
  let release!: () => void
  const held = new Promise<void>((resolve) => { release = resolve })
  await setup(page, [rice, beans], {
    stored: [], listItems: [listed(1, 'Milk')],
    listRoute: async (route, state) => { await held; await route.fulfill({ json: state.listItems }) },
  })
  await expect(toggle(page)).toHaveAttribute('aria-expanded', 'true')
  release()
  await expect(page.getByText('Milk', { exact: true })).toBeVisible()
  await expect(toggle(page)).toHaveAttribute('aria-expanded', 'true')
})

test('a stored list with items keeps the suggestions collapsed when the server answers empty', async ({ page }) => {
  let release!: () => void
  const held = new Promise<void>((resolve) => { release = resolve })
  await setup(page, [rice, beans], {
    stored: [listed(1, 'Milk')], listItems: [],
    listRoute: async (route, state) => { await held; await route.fulfill({ json: state.listItems }) },
  })
  await expect(toggle(page)).toHaveAttribute('aria-expanded', 'false')
  release()
  await expect(page.getByText('Milk', { exact: true })).toHaveCount(0)
  await expect(toggle(page)).toHaveAttribute('aria-expanded', 'false')
})

test('leaving the list and coming back collapses the suggestions again', async ({ page }) => {
  await setup(page, [rice, beans], { listItems: [listed(1, 'Milk')] })
  await toggle(page).click()
  await expect(toggle(page)).toHaveAttribute('aria-expanded', 'true')
  await openShopping(page, 'Shopping list')
  await expect(toggle(page)).toHaveAttribute('aria-expanded', 'false')
})

test('suggestions that arrive after the list do not change the state', async ({ page }) => {
  let release!: () => void
  const held = new Promise<void>((resolve) => { release = resolve })
  await setup(page, [rice, beans], {
    listItems: [listed(1, 'Milk')],
    suggestionsRoute: async (route, state) => { await held; await route.fulfill({ json: state.suggestions }) },
  })
  await expect(page.getByText('Milk', { exact: true })).toBeVisible()
  release()
  await expect(toggle(page)).toHaveAttribute('aria-expanded', 'false')
})
