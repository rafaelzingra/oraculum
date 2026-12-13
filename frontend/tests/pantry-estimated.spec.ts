import { expect, test, type Page, type Route } from '@playwright/test'
import { openPantry } from './helpers'

type Item = {
  productId: string; name: string; category: string; unit: string
  status: 'in_stock' | 'running_low' | 'out_of_stock'; adjusted: boolean; lastPurchaseDate: string
}

const item = (n: number, name: string, status: Item['status'], extra: Partial<Item> = {}): Item => ({
  productId: `00000000-0000-4000-8000-0000000001${String(n).padStart(2, '0')}`, name, category: 'pantry_staples',
  unit: 'quilograma', status, adjusted: false, lastPurchaseDate: '2026-12-01', ...extra,
})

const rice = item(1, 'Rice', 'in_stock')
const beans = item(2, 'Beans', 'running_low')
const coffee = item(3, 'Coffee', 'out_of_stock')

type Options = { list?: (route: Route) => Promise<void> | void; put?: (route: Route, state: State) => Promise<void> | void }
type State = { items: Item[]; puts: { id: string; body: unknown }[] }

async function setup(page: Page, items: Item[], options: Options = {}): Promise<State> {
  const state: State = { items: structuredClone(items), puts: [] }
  await page.setViewportSize({ width: 360, height: 740 })
  await page.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (r) => r.fulfill({ json: { id: 'user', email: 'person@example.com' } }))
  await page.route('**/families/me', (r) => r.fulfill({ json: { id: 'family', name: 'Family' } }))
  await page.route('**/families/me/members', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/products', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/stores', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/purchases', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list/suggestions', (route) => route.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/pantry', (r) => (options.list ? options.list(r) : r.fulfill({ json: state.items })))
  await page.route('**/families/me/pantry/products/*/adjustment', (r) => {
    const id = r.request().url().split('/products/')[1].split('/')[0]
    state.puts.push({ id, body: r.request().postDataJSON() })
    if (options.put) return options.put(r, state)
    const action = (r.request().postDataJSON() as { action: string }).action
    const current = state.items.find((entry) => entry.productId === id)!
    const updated: Item = { ...current, adjusted: true, status: action === 'ran_out' ? 'out_of_stock' : 'in_stock' }
    state.items = state.items.map((entry) => (entry.productId === id ? updated : entry))
    return r.fulfill({ json: updated })
  })
  await page.goto('/')
  await openPantry(page)
  return state
}

const card = (page: Page, name: string) => page.getByRole('listitem').filter({ hasText: name })
const noHorizontalScroll = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)

test.describe('estimated pantry list', () => {
  test('shows the estimate notice and one card per product with text status', async ({ page }) => {
    await setup(page, [rice, beans, coffee])
    await expect(page.getByText('Estimated from your purchases. It can be wrong.')).toBeVisible()
    await expect(page.getByRole('listitem')).toHaveCount(3)
    await expect(card(page, 'Rice')).toContainText('In stock')
    await expect(card(page, 'Rice')).toContainText('Pantry Staples — quilograma')
    await expect(card(page, 'Rice')).toContainText('Last purchase 01/12/2026')
    await expect(card(page, 'Beans')).toContainText('Running low')
    await expect(card(page, 'Coffee')).toContainText('Out of stock')
    await expect(page.getByText('Adjusted manually')).toHaveCount(0)
    expect(await noHorizontalScroll(page)).toBe(true)
  })

  test('shows distinct loading, empty and error states', async ({ page }) => {
    let release: () => void = () => undefined
    const gate = new Promise<void>((resolve) => { release = resolve })
    await setup(page, [], { list: async (r) => { await gate; await r.fulfill({ json: [] }) } })
    await expect(page.getByText('Loading pantry...')).toBeVisible()
    release()
    await expect(page.getByText('No products yet. Register a purchase to see your pantry.')).toBeVisible()
    await expect(page.getByText('Loading pantry...')).toHaveCount(0)
  })

  test('a failed load shows an error and not an empty list', async ({ page }) => {
    await setup(page, [], { list: (r) => r.fulfill({ status: 500, json: { error: 'x', code: 'X' } }) })
    await expect(page.getByRole('alert').filter({ hasText: 'Could not load pantry.' })).toBeVisible()
    await expect(page.getByText('No products yet')).toHaveCount(0)
    await expect(page.getByRole('listitem')).toHaveCount(0)
  })
})

test.describe('manual adjustment', () => {
  test('"Ran out" marks the product as out of stock with one tap', async ({ page }) => {
    const state = await setup(page, [rice, beans])
    await card(page, 'Rice').getByRole('button', { name: 'Ran out' }).click()
    await expect(card(page, 'Rice')).toContainText('Out of stock')
    await expect(card(page, 'Rice')).toContainText('Adjusted manually')
    await expect(card(page, 'Beans')).toContainText('Running low')
    await expect(card(page, 'Beans')).not.toContainText('Adjusted manually')
    expect(state.puts).toEqual([{ id: rice.productId, body: { action: 'ran_out' } }])
  })

  test('"Still have" brings the product back to in stock', async ({ page }) => {
    const state = await setup(page, [coffee])
    await card(page, 'Coffee').getByRole('button', { name: 'Still have' }).click()
    await expect(card(page, 'Coffee')).toContainText('In stock')
    await expect(card(page, 'Coffee')).toContainText('Adjusted manually')
    expect(state.puts).toEqual([{ id: coffee.productId, body: { action: 'still_have' } }])
  })

  test('a failed adjustment keeps the state and shows the message', async ({ page }) => {
    await setup(page, [rice], { put: (r) => r.fulfill({ status: 500, json: { error: 'x', code: 'X' } }) })
    await card(page, 'Rice').getByRole('button', { name: 'Ran out' }).click()
    await expect(card(page, 'Rice').getByRole('alert')).toContainText('Could not save the adjustment.')
    await expect(card(page, 'Rice')).toContainText('In stock')
    await expect(card(page, 'Rice')).not.toContainText('Adjusted manually')
    await expect(card(page, 'Rice').getByRole('button', { name: 'Ran out' })).toBeEnabled()
  })

  test('buttons are disabled while the adjustment is in progress', async ({ page }) => {
    let release: () => void = () => undefined
    const gate = new Promise<void>((resolve) => { release = resolve })
    await setup(page, [rice, beans], { put: async (r) => {
      await gate
      await r.fulfill({ json: { ...rice, status: 'out_of_stock', adjusted: true } })
    } })
    await card(page, 'Rice').getByRole('button', { name: 'Ran out' }).click()
    await expect(card(page, 'Rice').getByRole('button', { name: 'Ran out' })).toBeDisabled()
    await expect(card(page, 'Beans').getByRole('button', { name: 'Still have' })).toBeDisabled()
    release()
    await expect(card(page, 'Rice')).toContainText('Out of stock')
    await expect(card(page, 'Beans').getByRole('button', { name: 'Still have' })).toBeEnabled()
  })

  test('action buttons have 44 px targets and the page does not scroll sideways', async ({ page }) => {
    await setup(page, [rice, { ...beans, name: 'A very long product name that has to wrap inside the card' }])
    for (const button of await page.getByRole('button', { name: /^(Ran out|Still have)/ }).all()) {
      expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44)
    }
    expect(await noHorizontalScroll(page)).toBe(true)
  })
})

test.describe('counters and filters', () => {
  const filterButton = (page: Page, name: string) =>
    page.getByRole('group', { name: 'Filter by status' }).getByRole('button', { name, exact: true })
  const counters = (page: Page) => page.getByLabel('Pantry summary')

  test('shows the counters and filters by status with the showing line', async ({ page }) => {
    await setup(page, [rice, beans, coffee, item(4, 'Salt', 'out_of_stock')])
    await expect(counters(page)).toContainText('4Products')
    await expect(counters(page)).toContainText('1Running low')
    await expect(counters(page)).toContainText('2Out of stock')
    await expect(page.getByText('Showing 4 of 4 products')).toBeVisible()

    await filterButton(page, 'Out of stock').click()
    await expect(page.getByRole('listitem')).toHaveCount(2)
    await expect(page.getByText('Showing 2 of 4 products')).toBeVisible()
    await expect(filterButton(page, 'Out of stock')).toHaveAttribute('aria-pressed', 'true')

    await filterButton(page, 'Running low').click()
    await expect(page.getByRole('listitem')).toHaveCount(1)
    await expect(card(page, 'Beans')).toBeVisible()

    await filterButton(page, 'All').click()
    await expect(page.getByRole('listitem')).toHaveCount(4)
  })

  test('an empty filter says so and counters follow adjustments', async ({ page }) => {
    await setup(page, [rice, beans])
    await filterButton(page, 'Out of stock').click()
    await expect(page.getByText('No products in this status.')).toBeVisible()
    await expect(page.getByText('Showing 0 of 2 products')).toBeVisible()
    await filterButton(page, 'All').click()
    await card(page, 'Rice').getByRole('button', { name: 'Ran out' }).click()
    await expect(counters(page)).toContainText('1Out of stock')
    await filterButton(page, 'Out of stock').click()
    await expect(card(page, 'Rice')).toBeVisible()
    await card(page, 'Rice').getByRole('button', { name: 'Still have' }).click()
    await expect(page.getByText('No products in this status.')).toBeVisible()
    await expect(counters(page)).toContainText('0Out of stock')
  })

  test('filters are at least 44 px tall and fit at 360 px', async ({ page }) => {
    await setup(page, [rice, beans, coffee])
    for (const button of await page.getByRole('group', { name: 'Filter by status' }).getByRole('button').all()) {
      expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44)
    }
    expect(await noHorizontalScroll(page)).toBe(true)
  })
})
