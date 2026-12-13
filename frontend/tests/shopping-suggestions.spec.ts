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
  suggestionsRoute?: (route: Route, state: State) => Promise<void> | void
  put?: (route: Route, state: State) => Promise<void> | void
  post?: (route: Route, state: State) => Promise<void> | void
}

async function setup(page: Page, suggestions: Suggestion[], options: Options = {}): Promise<State> {
  const state: State = { suggestions: structuredClone(suggestions), listItems: [], puts: [], posts: [], reads: 0 }
  const products = suggestions.map((s) => ({ id: s.productId, name: s.name, category: s.category, unit: s.unit }))
  await page.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (r) => r.fulfill({ json: { id: 'user', email: 'person@example.com' } }))
  await page.route('**/families/me', (r) => r.fulfill({ json: { id: 'family', name: 'Family' } }))
  await page.route('**/families/me/members', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/products', (r) => r.fulfill({ json: products }))
  await page.route('**/families/me/stores', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/purchases', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list', (r) => r.fulfill({ json: state.listItems }))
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
  await page.goto('/')
  await openShopping(page)
  return state
}

const section = (page: Page) => page.getByRole('region', { name: 'Suggested items' })
const noHorizontalScroll = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)

test('shows suggested items with the note and the reason in text', async ({ page }) => {
  await setup(page, [rice, beans])
  await expect(section(page).getByRole('heading', { name: 'Suggested' })).toBeVisible()
  await expect(section(page).getByText('Suggested from your pantry. It can be wrong.')).toBeVisible()
  const items = section(page).getByRole('listitem')
  await expect(items).toHaveCount(2)
  await expect(items.nth(0)).toContainText('Rice')
  await expect(items.nth(0)).toContainText('Out of stock')
  await expect(items.nth(1)).toContainText('Beans')
  await expect(items.nth(1)).toContainText('Running low')
  expect(await noHorizontalScroll(page)).toBe(true)
})

test('hides the section when there are no suggestions', async ({ page }) => {
  await setup(page, [])
  await expect(page.getByText('No shopping list items yet.')).toBeVisible()
  await expect(section(page)).toHaveCount(0)
  await expect(page.getByText('Could not load suggestions.')).toHaveCount(0)
})

test('a failed suggestions load only affects the section', async ({ page }) => {
  await setup(page, [rice], { suggestionsRoute: (route) => route.fulfill({ status: 500, json: {} }) })
  await expect(page.getByText('Could not load suggestions.')).toBeVisible()
  await expect(section(page)).toHaveCount(0)
  await expect(page.getByText('No shopping list items yet.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Add to list' })).toBeVisible()
})

test('an unknown reason is rejected and only the section reports it', async ({ page }) => {
  await setup(page, [{ ...rice, reason: 'something_else' }])
  await expect(page.getByText('Could not load suggestions.')).toBeVisible()
  await expect(page.getByText('No shopping list items yet.')).toBeVisible()
})

test('Remove dismisses the suggestion, with 44 px targets and no horizontal scroll', async ({ page }) => {
  const state = await setup(page, [rice, beans])
  const remove = page.getByRole('button', { name: 'Remove Rice from suggestions' })
  expect((await remove.boundingBox())!.height).toBeGreaterThanOrEqual(44)
  await remove.click()
  await expect(page.getByText('Suggestion removed.')).toBeVisible()
  await expect(section(page).getByRole('listitem')).toHaveCount(1)
  await expect(section(page)).not.toContainText('Rice')
  expect(state.puts).toEqual([id(1)])
  expect(await noHorizontalScroll(page)).toBe(true)
})

test('Remove keeps the suggestion when the request is rejected', async ({ page }) => {
  await setup(page, [rice], {
    put: (route) => route.fulfill({ status: 400, json: { error: 'Dados de sugestão inválidos.', code: 'MUTATION_REJECTED' } }),
  })
  await page.getByRole('button', { name: 'Remove Rice from suggestions' }).click()
  await expect(page.getByText('Dados de sugestão inválidos.')).toBeVisible()
  await expect(section(page).getByRole('listitem')).toHaveCount(1)
})

test('Remove with an unknown outcome reloads the real state without retrying', async ({ page }) => {
  const state = await setup(page, [rice], { put: (route) => route.abort() })
  const readsBefore = state.reads
  await page.getByRole('button', { name: 'Remove Rice from suggestions' }).click()
  await expect(page.getByText('Outcome unknown.')).toBeVisible()
  await expect.poll(() => state.reads).toBe(readsBefore + 1)
  expect(state.puts).toHaveLength(1)
  await expect(section(page).getByRole('listitem')).toHaveCount(1)
})

test('Keep adds the item to the list and reloads list and suggestions', async ({ page }) => {
  const state = await setup(page, [rice, beans])
  const keep = page.getByRole('button', { name: 'Keep Rice on the list' })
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

test('Keep rejected leaves the suggestion and the list as they were', async ({ page }) => {
  await setup(page, [rice], {
    post: (route) => route.fulfill({ status: 400, json: { error: 'Dados do item inválidos.', code: 'MUTATION_REJECTED' } }),
  })
  await page.getByRole('button', { name: 'Keep Rice on the list' }).click()
  await expect(page.getByText('Dados do item inválidos.')).toBeVisible()
  await expect(section(page).getByRole('listitem')).toHaveCount(1)
  await expect(page.getByText('No shopping list items yet.')).toBeVisible()
})

test('Keep with an unknown outcome shows the real state without retrying', async ({ page }) => {
  const state = await setup(page, [rice], { post: (route) => route.abort() })
  await page.getByRole('button', { name: 'Keep Rice on the list' }).click()
  await expect(page.getByText('Outcome unknown.')).toBeVisible()
  expect(state.posts).toHaveLength(1)
  await expect(section(page).getByRole('listitem')).toHaveCount(1)
})

test('suggestions are reloaded after finishing shopping', async ({ page }) => {
  const state = await setup(page, [rice], { suggestionsRoute: (route, current) => route.fulfill({ json: current.suggestions }) })
  await page.getByRole('button', { name: 'Keep Rice on the list' }).click()
  await expect(section(page)).toHaveCount(0)
  await page.route('**/families/me/shopping-list/finish', (route) => {
    state.suggestions = [rice]
    state.listItems = []
    return route.fulfill({ json: [] })
  })
  await page.getByRole('button', { name: 'Finish shopping' }).click()
  await page.getByRole('button', { name: 'Finish', exact: true }).click()
  await expect(section(page).getByRole('listitem')).toHaveCount(1)
  await expect(section(page)).toContainText('Rice')
})

test('adding a product from the form drops it from Suggested', async ({ page }) => {
  const state = await setup(page, [rice, beans])
  const readsBefore = state.reads
  await page.locator('#shopping-list').getByLabel('Product').selectOption(id(1))
  await page.getByRole('button', { name: 'Add to list' }).click()
  await expect(page.getByRole('region', { name: 'Needed items' }).getByText('Rice')).toBeVisible()
  await expect(section(page).getByRole('listitem')).toHaveCount(1)
  await expect(section(page)).not.toContainText('Rice')
  expect(state.reads).toBeGreaterThan(readsBefore)
})

test('removing a list item that is running out brings it back to Suggested', async ({ page }) => {
  const state = await setup(page, [rice])
  await page.route('**/families/me/shopping-list/items/*', (route) => {
    const itemId = route.request().url().split('/items/')[1]
    state.listItems = []
    state.suggestions = [rice]
    return route.fulfill({ json: { id: itemId, deleted: true } })
  })
  await page.getByRole('button', { name: 'Keep Rice on the list' }).click()
  await expect(section(page)).toHaveCount(0)
  await page.getByRole('button', { name: 'More actions for Rice' }).click()
  await page.getByRole('button', { name: 'Remove Rice from shopping list' }).click()
  await expect(section(page).getByRole('listitem')).toHaveCount(1)
  await expect(section(page)).toContainText('Rice')
})
