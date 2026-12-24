import { expect, test, type Page, type Route } from '@playwright/test'
import { openPantry, openProductCard } from './helpers'

type Item = {
  productId: string; name: string; category: string; unit: string
  status: 'in_stock' | 'running_low' | 'out_of_stock'; adjusted: boolean; lastPurchaseDate: string
}

const item = (n: number, name: string, status: Item['status']): Item => ({
  productId: `00000000-0000-4000-8000-0000000002${String(n).padStart(2, '0')}`, name, category: 'pantry_staples',
  unit: 'quilograma', status, adjusted: false, lastPurchaseDate: '2026-12-01',
})

const rice = item(1, 'Rice', 'in_stock')
const beans = item(2, 'Beans', 'running_low')
const coffee = item(3, 'Coffee', 'out_of_stock')

type Handler = (route: Route) => Promise<void> | void
type Options = { put?: Handler; del?: Handler; items?: Item[] }
type State = { items: Item[]; hidden: Item[]; calls: string[] }

async function setup(page: Page, options: Options = {}): Promise<State> {
  const state: State = { items: options.items ?? [rice, beans, coffee], hidden: [], calls: [] }
  await page.setViewportSize({ width: 360, height: 740 })
  await page.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (r) => r.fulfill({ json: { id: 'user', email: 'person@example.com' } }))
  await page.route('**/families/me', (r) => r.fulfill({ json: { id: 'family', name: 'Family' } }))
  await page.route('**/families/me/members', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/products', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/stores', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/purchases', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list/suggestions', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/pantry', (r) => r.fulfill({ json: state.items }))
  await page.route('**/families/me/pantry/products/*/removal', (r) => {
    const id = r.request().url().split('/products/')[1].split('/')[0]
    const method = r.request().method()
    state.calls.push(`${method} ${id}`)
    const custom = method === 'PUT' ? options.put : options.del
    if (custom) return custom(r)
    if (method === 'PUT') {
      const found = state.items.find((entry) => entry.productId === id)!
      state.hidden.push(found)
      state.items = state.items.filter((entry) => entry.productId !== id)
    } else {
      state.items = [...state.items, ...state.hidden.filter((entry) => entry.productId === id)]
      state.hidden = state.hidden.filter((entry) => entry.productId !== id)
    }
    return r.fulfill({ status: 204 })
  })
  await page.goto('/')
  await openPantry(page)
  return state
}

const card = (page: Page, name: string) => page.getByRole('listitem').filter({ hasText: name })
const noHorizontalScroll = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)

const panel = (page: Page) => page.getByRole('dialog')

async function removeProduct(page: Page, name: string) {
  await openProductCard(page, new RegExp(`^${name}, `))
  await page.getByRole('button', { name: `Remove ${name} from pantry` }).click()
}

test.describe('pantry cleanup', () => {
  test('panel opens, closes with Escape and removing shows the notice with counters updated', async ({ page }) => {
    const state = await setup(page)
    const coffeeCard = page.getByRole('button', { name: /^Coffee, / })
    await expect(coffeeCard).toHaveAttribute('aria-expanded', 'false')
    await coffeeCard.click()
    await expect(coffeeCard).toHaveAttribute('aria-expanded', 'true')
    await page.keyboard.press('Escape')
    await expect(coffeeCard).toHaveAttribute('aria-expanded', 'false')
    await expect(coffeeCard).toBeFocused()

    await removeProduct(page, 'Coffee')
    await expect(page.getByRole('status').filter({ hasText: 'Removed Coffee' })).toBeVisible()
    await expect(card(page, 'Coffee')).toHaveCount(0)
    await expect(page.getByText('Showing 2 of 2 products')).toBeVisible()
    await expect(page.getByRole('group', { name: 'Filter by status' }).getByRole('button', { name: /^Out of stock / })).toHaveText('Out of stock 0')
    expect(state.calls).toEqual([`PUT ${coffee.productId}`])
    expect(await noHorizontalScroll(page)).toBe(true)
    const box = await page.getByRole('button', { name: 'Undo' }).boundingBox()
    expect(box!.height).toBeGreaterThanOrEqual(44)
  })

  test('Undo reloads the list with the product back', async ({ page }) => {
    const state = await setup(page)
    await removeProduct(page, 'Beans')
    await page.getByRole('button', { name: 'Undo' }).click()
    await expect(card(page, 'Beans')).toBeVisible()
    await expect(page.getByText('Removed Beans')).toHaveCount(0)
    expect(state.calls).toEqual([`PUT ${beans.productId}`, `DELETE ${beans.productId}`])
  })

  test('failed removal keeps the product and shows the message', async ({ page }) => {
    await setup(page, { put: (r) => r.fulfill({ status: 500, json: {} }) })
    await removeProduct(page, 'Rice')
    await expect(panel(page)).toContainText('Could not remove the product. Try again.')
    await expect(card(page, 'Rice')).toHaveCount(1)
    await expect(page.getByText('Removed Rice')).toHaveCount(0)
    await expect(page.getByText('Showing 3 of 3 products')).toBeVisible()
  })

  test('removal of an already gone product shows the not-found message', async ({ page }) => {
    await setup(page, { put: (r) => r.fulfill({ status: 404, json: {} }) })
    await removeProduct(page, 'Rice')
    await expect(panel(page)).toContainText('This product is no longer in the pantry.')
  })

  test('failed undo keeps the notice and shows the message', async ({ page }) => {
    await setup(page, { del: (r) => r.fulfill({ status: 500, json: {} }) })
    await removeProduct(page, 'Rice')
    await page.getByRole('button', { name: 'Undo' }).click()
    await expect(page.getByText('Could not undo the removal. Try again.')).toBeVisible()
    await expect(page.getByText('Removed Rice')).toBeVisible()
    await expect(card(page, 'Rice')).toHaveCount(0)
  })

  test('the notice disappears after 8 seconds', async ({ page }) => {
    await page.clock.install()
    await setup(page)
    await removeProduct(page, 'Rice')
    await expect(page.getByText('Removed Rice')).toBeVisible()
    await page.clock.fastForward(7000)
    await expect(page.getByText('Removed Rice')).toBeVisible()
    await page.clock.fastForward(1500)
    await expect(page.getByText('Removed Rice')).toHaveCount(0)
  })

  test('the notice goes away with the next action', async ({ page }) => {
    await setup(page)
    await removeProduct(page, 'Rice')
    await expect(page.getByText('Removed Rice')).toBeVisible()
    await removeProduct(page, 'Beans')
    await expect(page.getByText('Removed Rice')).toHaveCount(0)
    await expect(page.getByText('Removed Beans')).toBeVisible()
  })

  test('touch targets are at least 44px and there is no horizontal scroll', async ({ page }) => {
    await setup(page)
    await openProductCard(page, /^Rice, /)
    for (const name of ['Remove Rice from pantry', 'Ran out of Rice', 'Still have Rice', 'Close']) {
      const box = await page.getByRole('button', { name }).boundingBox()
      expect(box!.height).toBeGreaterThanOrEqual(44)
      expect(box!.width).toBeGreaterThanOrEqual(44)
    }
    expect(await noHorizontalScroll(page)).toBe(true)
  })
})

test.describe('pantry cleanup with pages (039)', () => {
  const many = Array.from({ length: 21 }, (_, index) => item(index + 10, `Product ${String(index + 1).padStart(2, '0')}`, 'in_stock'))

  test('removing the only item of the last page goes back a page and Undo brings it back', async ({ page }) => {
    await setup(page, { items: many })
    await expect(page.getByText('Page 1 of 2')).toBeVisible()
    await page.getByRole('button', { name: 'Next page' }).click()
    await expect(page.getByText('Page 2 of 2')).toBeVisible()
    await removeProduct(page, 'Product 21')
    await expect(page.getByText('Showing 20 of 20 products')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Next page' })).toHaveCount(0)
    await expect(card(page, 'Product 01')).toBeVisible()
    await page.getByRole('button', { name: 'Undo' }).click()
    await expect(page.getByText('Showing 21 of 21 products')).toBeVisible()
    await expect(page.getByText('Page 1 of 2')).toBeVisible()
  })

  test('the open dialog blocks the page and no dialog stays open after changing page', async ({ page }) => {
    await setup(page, { items: many })
    const first = page.getByRole('button', { name: /^Product 01, / })
    await first.click()
    await expect(first).toHaveAttribute('aria-expanded', 'true')
    await page.keyboard.press('Escape')
    await expect(panel(page)).toHaveCount(0)
    await page.getByRole('button', { name: 'Next page' }).click()
    await page.getByRole('button', { name: 'Previous page' }).click()
    await expect(first).toHaveAttribute('aria-expanded', 'false')
    await expect(panel(page)).toHaveCount(0)
  })
})
