import { expect, test, type Page } from '@playwright/test'
import { openProducts, openPantry, openProductCard, openShopping } from './helpers'

// Feature 068: cartões compactos em linha na Despensa e em Produtos, com os números nos botões de filtro.

const uuid = (kind: number, n: number) => `00000000-0000-4000-8000-${String(kind).padStart(4, '0')}${String(n).padStart(8, '0')}`
const longName = 'Biscoito recheado de chocolate com avelã e coco ralado extra grande'
const nameOf = (index: number) => (index === 0 ? longName : `Produto ${String(index + 1).padStart(2, '0')}`)
const status = ['in_stock', 'running_low', 'out_of_stock'] as const
const products = Array.from({ length: 20 }, (_, index) => ({ id: uuid(1, index + 1), name: nameOf(index), category: 'pantry_staples', unit: 'unidade' }))
const pantry = Array.from({ length: 20 }, (_, index) => ({
  productId: uuid(2, index + 1), name: nameOf(index), category: 'pantry_staples', unit: 'unidade',
  status: status[index % 3], adjusted: false, lastPurchaseDate: '2026-12-01',
}))

async function setup(page: Page, width = 360, theme = 'light') {
  await page.setViewportSize({ width, height: 740 })
  await page.addInitScript((value) => window.localStorage.setItem('oraculum.theme', value), theme)
  await page.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (r) => r.fulfill({ json: { id: 'user', email: 'person@example.com' } }))
  await page.route('**/families/me', (r) => r.fulfill({ json: { id: 'family', name: 'Family' } }))
  await page.route('**/families/me/members', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/stores', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/purchases', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list/suggestions', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/products', (r) => r.fulfill({ json: products }))
  let current = [...pantry]
  let hidden: typeof pantry = []
  await page.route('**/families/me/pantry', (r) => r.fulfill({ json: current }))
  await page.route('**/families/me/pantry/products/*/adjustment', (r) => {
    const id = r.request().url().split('/products/')[1].split('/')[0]
    current = current.map((entry) => (entry.productId === id ? { ...entry, adjusted: true, status: 'out_of_stock' } : entry))
    return r.fulfill({ json: current.find((entry) => entry.productId === id) })
  })
  await page.route('**/families/me/pantry/products/*/removal', (r) => {
    const id = r.request().url().split('/products/')[1].split('/')[0]
    if (r.request().method() === 'PUT') {
      hidden = current.filter((entry) => entry.productId === id)
      current = current.filter((entry) => entry.productId !== id)
    } else {
      current = [...current, ...hidden]
    }
    return r.fulfill({ status: 204 })
  })
  await page.goto('/')
}

const cards = (page: Page) => page.locator('.product-grid').getByRole('button')
const filters = (page: Page) => page.getByRole('group', { name: 'Filter by status' })
const noHorizontalScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)

test.describe('compact pantry', () => {
  test('shows at least 8 whole cards at 360 x 740 without scrolling', async ({ page }) => {
    await setup(page)
    await openPantry(page)
    await expect(cards(page)).toHaveCount(20)
    // O limite de baixo é o topo da barra de navegação fixa (.sidebar), que cobre o que passa dele; o 1º cartão tem nome longo.
    const inside = await cards(page).evaluateAll((nodes) => {
      const limit = document.querySelector('.sidebar')!.getBoundingClientRect().top
      return nodes.filter((node) => { const box = node.getBoundingClientRect(); return box.top >= 0 && box.bottom <= limit }).length
    })
    expect(inside).toBeGreaterThanOrEqual(8)
  })

  for (const theme of ['light', 'dark']) {
    for (const width of [360, 768, 1440]) {
      test(`has no horizontal scroll at ${width} px in the ${theme} theme`, async ({ page }) => {
        await setup(page, width, theme)
        await openPantry(page)
        await expect(cards(page)).toHaveCount(20)
        expect(await noHorizontalScroll(page)).toBe(true)
      })
    }
  }

  test('keeps a long name inside the card in at most two lines', async ({ page }) => {
    await setup(page)
    await openPantry(page)
    const name = cards(page).first().locator('.product-card-name')
    await expect(name).toHaveText(longName)
    const box = (await name.boundingBox())!
    const card = (await cards(page).first().boundingBox())!
    const lineHeight = await name.evaluate((node) => parseFloat(getComputedStyle(node).lineHeight))
    expect(box.height).toBeLessThanOrEqual(lineHeight * 2 + 1)
    expect(box.x + box.width).toBeLessThanOrEqual(card.x + card.width)
    expect(card.height).toBeGreaterThanOrEqual(44)
  })

  test('opens with Enter and Space and returns the focus to the card on close', async ({ page }) => {
    await setup(page)
    await openPantry(page)
    const first = cards(page).nth(1)
    await first.focus()
    await page.keyboard.press('Enter')
    await expect(first).toHaveAttribute('aria-expanded', 'true')
    await page.keyboard.press('Escape')
    await expect(first).toBeFocused()
    await expect(first).toHaveAttribute('aria-expanded', 'false')
    await page.keyboard.press('Space')
    await expect(first).toHaveAttribute('aria-expanded', 'true')
  })

  test('shows the counts on the filters and updates them after ran out, remove and undo', async ({ page }) => {
    await setup(page)
    await openPantry(page)
    await expect(filters(page).getByRole('button', { name: 'All 20' })).toBeVisible()
    await expect(filters(page).getByRole('button', { name: 'Running low 7' })).toBeVisible()
    await expect(filters(page).getByRole('button', { name: 'Out of stock 6' })).toBeVisible()
    await expect(page.locator('.pantry-counters')).toHaveCount(0)

    await openProductCard(page, /^Produto 02, /)
    await page.getByRole('button', { name: /^Ran out/ }).click()
    await expect(filters(page).getByRole('button', { name: 'Running low 6' })).toBeVisible()
    await expect(filters(page).getByRole('button', { name: 'Out of stock 7' })).toBeVisible()

    await openProductCard(page, /^Produto 03, /)
    await page.getByRole('button', { name: 'Remove Produto 03 from pantry' }).click()
    await expect(filters(page).getByRole('button', { name: 'All 19' })).toBeVisible()
    await expect(filters(page).getByRole('button', { name: 'Out of stock 6' })).toBeVisible()
    await page.getByRole('button', { name: 'Undo' }).click()
    await expect(filters(page).getByRole('button', { name: 'All 20' })).toBeVisible()
    await expect(filters(page).getByRole('button', { name: 'Out of stock 7' })).toBeVisible()
  })

  test('shows Products in the same format, without status and with the same actions', async ({ page }) => {
    await setup(page)
    await openProducts(page)
    await expect(cards(page)).toHaveCount(20)
    await expect(cards(page).nth(1).locator('.product-card-text > *')).toHaveCount(1)
    expect((await cards(page).nth(1).boundingBox())!.height).toBeLessThan(80)
    expect(await noHorizontalScroll(page)).toBe(true)
    await openProductCard(page, /^Produto 02, /)
    await expect(page.getByRole('dialog', { name: /^Actions for / })).toBeVisible()
  })
})
