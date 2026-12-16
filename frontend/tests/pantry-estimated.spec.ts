import { expect, test, type Page, type Route } from '@playwright/test'
import { openPantry, openProductCard } from './helpers'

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

const panel = (page: Page) => page.getByRole('dialog', { name: /^Actions for / })
const card = (page: Page, name: string) => page.getByRole('listitem').filter({ hasText: name })
const noHorizontalScroll = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)

test.describe('estimated pantry list', () => {
  test('shows the estimate notice and one card per product with text status', async ({ page }) => {
    await setup(page, [rice, beans, coffee])
    await expect(page.getByText('Estimated from your purchases. It can be wrong.')).toBeVisible()
    await expect(page.getByRole('listitem')).toHaveCount(3)
    await expect(card(page, 'Rice')).toContainText('In stock')
    await openProductCard(page, /^Rice, /)
    await expect(panel(page)).toContainText('Pantry Staples — quilograma')
    await expect(panel(page)).toContainText('Last purchase 12/01/2026')
    await expect(card(page, 'Beans')).toContainText('Running low')
    await expect(card(page, 'Coffee')).toContainText('Out of stock')
    await expect(page.getByText('Adjusted manually')).toHaveCount(0)
    expect(await noHorizontalScroll(page)).toBe(true)
  })
})

test.describe('manual adjustment', () => {
  test('"Ran out" marks the product as out of stock with one tap', async ({ page }) => {
    const state = await setup(page, [rice, beans])
    await openProductCard(page, /^Rice, /)
    await panel(page).getByRole('button', { name: 'Ran out' }).click()
    await expect(card(page, 'Rice')).toContainText('Out of stock')
    await expect(panel(page)).toContainText('Adjusted manually')
    await expect(card(page, 'Beans')).toContainText('Running low')
    await openProductCard(page, /^Beans, /)
    await expect(panel(page)).not.toContainText('Adjusted manually')
    expect(state.puts).toEqual([{ id: rice.productId, body: { action: 'ran_out' } }])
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
})
