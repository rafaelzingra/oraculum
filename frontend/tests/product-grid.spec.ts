import { expect, test, type Locator, type Page } from '@playwright/test'
import { openPantry, openProductCard, openShopping } from './helpers'

// Feature 042: grade de cartões no catálogo e na despensa, com painel de ações aberto pelo toque.

const uuid = (kind: number, n: number) => `00000000-0000-4000-8000-${String(kind).padStart(4, '0')}${String(n).padStart(8, '0')}`
const products = Array.from({ length: 25 }, (_, index) => ({
  id: uuid(1, index + 1), name: `Item ${String(index + 1).padStart(2, '0')}`, category: 'pantry_staples', unit: 'unidade',
}))
const status = ['in_stock', 'running_low', 'out_of_stock'] as const
const pantry = Array.from({ length: 25 }, (_, index) => ({
  productId: uuid(2, index + 1), name: `Item ${String(index + 1).padStart(2, '0')}`, category: 'pantry_staples', unit: 'unidade',
  status: status[index % 3], adjusted: false, lastPurchaseDate: '2026-12-01',
}))

async function setup(page: Page, options: { removalStatus?: number; adjustStatus?: number; width?: number } = {}) {
  await page.setViewportSize({ width: options.width ?? 360, height: 740 })
  await page.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (r) => r.fulfill({ json: { id: 'user', email: 'person@example.com' } }))
  await page.route('**/families/me', (r) => r.fulfill({ json: { id: 'family', name: 'Family' } }))
  await page.route('**/families/me/members', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/stores', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/purchases', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list/suggestions', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list', (r) => r.fulfill({ json: [] }))
  let current = [...products]
  await page.route('**/families/me/products', (r) => r.fulfill({ json: current }))
  await page.route('**/families/me/products/*', (r) => {
    const id = r.request().url().split('/').pop()
    current = current.filter((item) => item.id !== id)
    return r.fulfill({ status: 204 })
  })
  await page.route('**/families/me/pantry', (r) => r.fulfill({ json: pantry }))
  await page.route('**/families/me/pantry/products/*/adjustment', (r) =>
    r.fulfill({ status: options.adjustStatus ?? 500, json: {} }))
  await page.route('**/families/me/pantry/products/*/removal', (r) =>
    r.fulfill({ status: options.removalStatus ?? 204, json: {} }))
  await page.goto('/')
}

const grid = (page: Page) => page.locator('.product-grid')
const panel = (page: Page) => page.getByRole('dialog', { name: /^Actions for / })
const noHorizontalScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)

/** Colunas da primeira linha da grade: quantos cartões compartilham a mesma posição vertical. */
async function columns(cards: Locator) {
  const tops = await cards.evaluateAll((nodes) => nodes.map((node) => Math.round(node.getBoundingClientRect().top)))
  return tops.filter((top) => top === tops[0]).length
}

test.describe('catalog grid', () => {
  test('shows two columns with 44 px cards and no horizontal scroll at 360 px, more columns at 1024 px', async ({ page }) => {
    await setup(page)
    await openShopping(page, 'Products')
    const cards = grid(page).getByRole('button')
    await expect(cards).toHaveCount(20)
    expect(await columns(cards)).toBe(2)
    expect(await noHorizontalScroll(page)).toBe(true)
    for (const card of await cards.all()) expect((await card.boundingBox())!.height).toBeGreaterThanOrEqual(44)
    await expect(cards.first().locator('.product-card-name')).toHaveText('Item 01')

    await page.setViewportSize({ width: 1024, height: 740 })
    expect(await columns(cards)).toBeGreaterThan(2)
  })

  test('opens, switches and closes the panel with Close and Escape, returning focus to the card', async ({ page }) => {
    await setup(page)
    await openShopping(page, 'Products')
    const first = page.getByRole('button', { name: 'Item 01, Pantry Staples, unidade', exact: true })
    await first.click()
    await expect(first).toHaveAttribute('aria-expanded', 'true')
    await expect(panel(page)).toBeVisible()
    await expect(panel(page).getByRole('heading', { name: 'Item 01' })).toBeFocused()
    for (const name of ['Edit Item 01, Pantry Staples, unidade', 'Delete Item 01, Pantry Staples, unidade', 'Close']) {
      expect((await panel(page).getByRole('button', { name, exact: true }).boundingBox())!.height).toBeGreaterThanOrEqual(44)
    }
    expect(await noHorizontalScroll(page)).toBe(true)

    const second = page.getByRole('button', { name: 'Item 02, Pantry Staples, unidade', exact: true })
    await second.click()
    await expect(first).toHaveAttribute('aria-expanded', 'false')
    await expect(second).toHaveAttribute('aria-expanded', 'true')
    await expect(panel(page)).toHaveCount(1)
    await expect(panel(page)).toHaveAccessibleName('Actions for Item 02')

    await panel(page).getByRole('button', { name: 'Close', exact: true }).click()
    await expect(panel(page)).toHaveCount(0)
    await expect(second).toBeFocused()

    await first.click()
    await page.keyboard.press('Escape')
    await expect(panel(page)).toHaveCount(0)
    await expect(first).toBeFocused()
  })

  test('closes the panel when the search or the page changes and keeps search and pagination working', async ({ page }) => {
    await setup(page)
    await openShopping(page, 'Products')
    await expect(page.getByText('Page 1 of 2')).toBeVisible()
    await openProductCard(page, 'Item 01, Pantry Staples, unidade')
    await page.getByLabel('Search products').fill('item 0')
    await expect(panel(page)).toHaveCount(0)
    await expect(grid(page).getByRole('button')).toHaveCount(9)
    await page.getByLabel('Search products').fill('')

    await openProductCard(page, 'Item 02, Pantry Staples, unidade')
    await page.getByRole('button', { name: 'Next page' }).click()
    await expect(panel(page)).toHaveCount(0)
    await expect(grid(page).getByRole('button')).toHaveCount(5)
    await expect(page.getByRole('button', { name: 'Item 21, Pantry Staples, unidade', exact: true })).toBeVisible()
  })

  test('deleting with success closes the panel', async ({ page }) => {
    await setup(page)
    await openShopping(page, 'Products')
    await openProductCard(page, 'Item 03, Pantry Staples, unidade')
    await page.getByRole('button', { name: 'Delete Item 03, Pantry Staples, unidade' }).click()
    await page.getByRole('button', { name: 'Confirm delete Item 03, Pantry Staples, unidade' }).click()
    await expect(page.getByText('Product deleted.')).toBeVisible()
    await expect(panel(page)).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Item 03, Pantry Staples, unidade', exact: true })).toHaveCount(0)
    await expect(page.getByRole('heading', { name: 'Products' })).toBeFocused()
  })
})

test.describe('pantry grid', () => {
  test('shows two columns, the status as text on each card and no horizontal scroll at 360 px', async ({ page }) => {
    await setup(page)
    await openPantry(page)
    const cards = grid(page).getByRole('button')
    await expect(cards).toHaveCount(20)
    expect(await columns(cards)).toBe(2)
    expect(await noHorizontalScroll(page)).toBe(true)
    await expect(cards.nth(0)).toContainText('In stock')
    await expect(cards.nth(1)).toContainText('Running low')
    await expect(cards.nth(2)).toContainText('Out of stock')
    await expect(page.getByRole('button', { name: /^More actions/ })).toHaveCount(0)

    await page.setViewportSize({ width: 1024, height: 740 })
    expect(await columns(cards)).toBeGreaterThan(2)
  })

  test('filters, searches and paginates with no dialog left open', async ({ page }) => {
    await setup(page)
    await openPantry(page)
    await expect(page.getByText('Page 1 of 2')).toBeVisible()
    await openProductCard(page, /^Item 01, /)
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await page.getByRole('group', { name: 'Filter by status' }).getByRole('button', { name: /^Running low \d+$/ }).click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(grid(page).getByRole('button')).toHaveCount(8)
    await page.getByRole('group', { name: 'Filter by status' }).getByRole('button', { name: /^All \d+$/ }).click()
    await page.getByLabel('Search pantry').fill('item 25')
    await expect(grid(page).getByRole('button')).toHaveCount(1)
    await page.getByLabel('Search pantry').fill('')
    await openProductCard(page, /^Item 01, /)
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: 'Next page' }).click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
  })

  test('a successful removal closes the panel', async ({ page }) => {
    await setup(page)
    await openPantry(page)
    await openProductCard(page, /^Item 01, /)
    const card = page.getByRole('button', { name: /^Item 01, / })
    await expect(card).toHaveAttribute('aria-haspopup', 'dialog')
    await expect(card).toHaveAttribute('aria-expanded', 'true')
    await expect(card).not.toHaveAttribute('aria-controls')
    await expect(page.getByRole('dialog')).toContainText('Item 01')
    await page.getByRole('dialog').getByRole('button', { name: 'Remove Item 01 from pantry' }).click()
    await expect(page.getByText('Removed Item 01')).toBeVisible()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(page.getByRole('heading', { name: 'Pantry' })).toBeFocused()
    await page.getByRole('button', { name: 'Undo' }).click()
    await expect(page.getByRole('button', { name: /^Item 01, / })).toBeVisible()
    await expect(page.getByRole('button', { name: /^Item 01, / })).not.toHaveAttribute('aria-controls')
  })

  test('a failed "Ran out" or "Still have" keeps the panel open with the error', async ({ page }) => {
    await setup(page)
    await openPantry(page)
    await openProductCard(page, /^Item 01, /)
    await page.getByRole('dialog').getByRole('button', { name: 'Ran out of Item 01' }).click()
    await expect(page.getByRole('dialog')).toContainText('Could not save the adjustment. Try again.')
    await expect(grid(page).getByRole('button', { name: /^Item 01, / })).toContainText('In stock')
    await page.getByRole('dialog').getByRole('button', { name: 'Still have Item 01' }).click()
    await expect(page.getByRole('dialog')).toContainText('Could not save the adjustment. Try again.')
    await expect(page.getByRole('dialog')).toHaveCount(1)
  })

  test('a failed removal keeps the panel open with the error', async ({ page }) => {
    await setup(page, { removalStatus: 500 })
    await openPantry(page)
    await openProductCard(page, /^Item 01, /)
    await page.getByRole('dialog').getByRole('button', { name: 'Remove Item 01 from pantry' }).click()
    await expect(page.getByRole('dialog')).toContainText('Could not remove the product. Try again.')
    await expect(page.getByRole('dialog')).toHaveCount(1)
    await expect(page.getByText('Removed Item 01')).toHaveCount(0)
  })
})
