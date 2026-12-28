import { expect, test, type Page } from '@playwright/test'
import { openProducts, goToShoppingTile, openShopping, withSummary } from './helpers'

const accessKey = '35261212345678000195650010000001231123456784'
const store = { id: '00000000-0000-4000-8000-000000000001', name: 'Market' }
const rice = { id: '00000000-0000-4000-8000-000000000011', name: 'Rice', category: 'pantry_staples', unit: 'unidade' }
const tiles = ['Shopping list', 'Read receipt', 'Manual purchase', 'Purchase history']
const blankPng = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==', 'base64')

async function setup(page: Page) {
  const products = [rice]
  await page.setViewportSize({ width: 360, height: 740 })
  await page.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (r) => r.fulfill({ json: { id: 'user', email: 'person@example.com' } }))
  await page.route('**/families/me', (r) => r.fulfill({ json: { id: 'family', name: 'Family' } }))
  await page.route('**/families/me/members', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/products', (r) => r.fulfill({ json: products }))
  await page.route('**/families/me/stores', (r) => r.fulfill({ json: [store] }))
  await page.route('**/families/me/shopping-list/suggestions', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/purchases', (r) => {
    if (r.request().method() === 'GET') return r.fulfill({ json: [] })
    const body = r.request().postDataJSON() as { date: string; newProducts?: { key: string; name: string; category: string; unit: string }[]; items: { quantity: string; unitPrice: string; newProductKey?: string }[] }
    const added = (body.newProducts ?? []).map((product, index) => ({ id: `00000000-0000-4000-8000-00000000002${index}`, name: product.name, category: product.category, unit: product.unit }))
    products.push(...added)
    return r.fulfill({ status: 201, json: withSummary({
      id: '00000000-0000-4000-8000-000000000099', date: body.date, store,
      items: body.items.map((item, index) => ({ product: added[index] ?? rice, quantity: item.quantity, unitPrice: item.unitPrice })),
    }) })
  })
  await page.route('**/families/me/receipt-imports', (r) => r.fulfill({ json: {
    accessKey, issueDate: '2026-12-12', issuerName: 'MERCADO EXEMPLO LTDA', alreadyImported: false,
    items: [{ description: 'BANANA PRATA KG', quantity: '1', unit: 'KG', unitPrice: '5.99', suggestedProduct: null }],
  } }))
  await page.goto('/')
}

const menu = (page: Page) => page.getByRole('navigation', { name: 'Shopping sections' })
const noHorizontalScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)

test('shows the menu with four tiles and no section', async ({ page }) => {
  await setup(page)
  await openShopping(page)
  await expect(menu(page).getByRole('link')).toHaveText(tiles)
  await expect(page.getByText('Choose what you want to do.')).toBeVisible()
  await expect(page.locator('#products, #shopping-list, #receipt-import, #register-purchase, #purchases')).toHaveCount(0)
  const boxes = await menu(page).getByRole('link').evaluateAll((links) => links.map((link) => link.getBoundingClientRect()))
  expect(new Set(boxes.slice(0, 2).map((box) => Math.round(box.y))).size).toBe(1)
  expect(boxes[0].x).toBeLessThan(boxes[1].x)
  for (const box of boxes) {
    expect(box.height).toBeGreaterThanOrEqual(44)
    expect(box.right).toBeLessThanOrEqual(360)
  }
  expect(await noHorizontalScroll(page)).toBe(true)
})

test('each tile opens its section, changes the address and the browser back returns to the menu', async ({ page }) => {
  await setup(page)
  await openShopping(page)
  const sections: [string, string, string][] = [
    ['Shopping list', 'list', '#shopping-list'], ['Read receipt', 'receipt', '#receipt-import'],
    ['Manual purchase', 'manual', '#register-purchase'], ['Purchase history', 'history', '#purchases'],
  ]
  for (const [tile, hash, panel] of sections) {
    await menu(page).getByRole('link', { name: tile }).click()
    await expect(page).toHaveURL(new RegExp(`#shopping-list/${hash}$`))
    await expect(page.locator(panel)).toBeVisible()
    expect(await noHorizontalScroll(page)).toBe(true)
    await expect(page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Shopping', exact: true })).toHaveAttribute('aria-current', 'page')
    await page.goBack()
    await expect(menu(page)).toBeVisible()
    await expect(page).toHaveURL(/#shopping-list$/)
  }
})

test('opens a section directly and shows the menu for an unknown address', async ({ page }) => {
  await setup(page)
  await page.goto('/#shopping-list/list')
  await expect(page.locator('#shopping-list')).toBeVisible()
  await page.goto('/#shopping-list/nowhere')
  await page.reload()
  await expect(menu(page)).toBeVisible()
})

test('the old Products address opens the Settings tab and swaps the hash without stacking history', async ({ page }) => {
  await setup(page)
  await page.goto('/#dashboard')
  const before = await page.evaluate(() => window.history.length)
  await page.goto('/#shopping-list/products')
  await expect(page.getByRole('tab', { name: 'Products', exact: true })).toHaveAttribute('aria-selected', 'true')
  await expect(page.locator('#products')).toBeVisible()
  await expect(page).toHaveURL(/#settings\/products$/)
  expect(await page.evaluate(() => window.history.length)).toBeLessThanOrEqual(before + 1)
})

test('Shopping in the main navigation returns to the menu from a section', async ({ page }) => {
  await setup(page)
  await openShopping(page, 'Shopping list')
  await expect(page.locator('#shopping-list')).toBeVisible()
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Shopping', exact: true }).click()
  await expect(menu(page)).toBeVisible()
})

test('Back to Shopping returns to the menu and the section title receives focus', async ({ page }) => {
  await setup(page)
  await openShopping(page, 'Purchase history')
  await expect(page.getByRole('heading', { name: 'Purchases', level: 2 })).toBeFocused()
  await page.getByRole('link', { name: 'Back to Shopping' }).click()
  await expect(menu(page)).toBeVisible()
})

test('the Read receipt title keeps the focus when the catalog loads late', async ({ page }) => {
  await setup(page)
  await page.route('**/families/me/products', async (r) => {
    await new Promise((resolve) => setTimeout(resolve, 1000))
    await r.fulfill({ json: [rice] })
  })
  await page.goto('/#shopping-list/receipt')
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Import receipt', level: 2 })).toBeVisible()
  await expect(page.getByText('Loading...')).toHaveCount(0)
  await expect(page.getByRole('heading', { level: 2 }).first()).toBeFocused()
})

test('Add product opens and closes the form', async ({ page }) => {
  await setup(page)
  await openProducts(page)
  const toggle = page.getByRole('button', { name: 'Add product' })
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  await expect(page.getByLabel('Product name')).toHaveCount(0)
  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-expanded', 'true')
  await expect(page.getByLabel('Product name')).toBeVisible()
  await toggle.click()
  await expect(page.getByLabel('Product name')).toHaveCount(0)
})

test('the Read receipt button is only on the menu and in the purchase history', async ({ page }) => {
  await setup(page)
  await openShopping(page)
  const fab = page.locator('.receipt-fab')
  await expect(fab).toBeVisible()
  for (const tile of ['Shopping list', 'Manual purchase', 'Purchase history']) {
    await goToShoppingTile(page, tile as 'Manual purchase')
    if (tile === 'Purchase history') await expect(fab).toBeVisible()
    else await expect(fab).toHaveCount(0)
  }
  await fab.click()
  await expect(page).toHaveURL(/#shopping-list\/receipt$/)
  await expect(page.locator('#receipt-import')).toBeVisible()
  await expect(fab).toHaveCount(0)
})

test('Register manually opens Manual purchase', async ({ page }) => {
  await setup(page)
  await openShopping(page, 'Read receipt')
  await page.getByLabel('Take photo').setInputFiles({ name: 'blank.png', mimeType: 'image/png', buffer: blankPng })
  await page.getByRole('button', { name: 'Register manually' }).click()
  await expect(page).toHaveURL(/#shopping-list\/manual$/)
  await expect(page.locator('#register-purchase')).toBeVisible()
})

test('a receipt that creates a product lists it in Products and Manual purchase', async ({ page }) => {
  await setup(page)
  await openShopping(page, 'Read receipt')
  await page.getByLabel('Take photo').setInputFiles('tests/fixtures/receipt-qr.png')
  await page.getByLabel('Receipt store').selectOption(`s:${store.id}`)
  await page.getByRole('button', { name: 'Confirm purchase' }).click()
  await expect(page.getByText('Purchase imported from the receipt.')).toBeVisible()
  await openProducts(page)
  await expect(page.getByRole('listitem').filter({ hasText: 'BANANA PRATA KG' })).toHaveCount(1)
  await openShopping(page, 'Manual purchase')
  await page.getByRole('combobox', { name: 'Purchase product 1' }).fill('BANANA PRATA')
  await expect(page.getByRole('option').filter({ hasText: 'BANANA PRATA KG' })).toHaveCount(1)
})
