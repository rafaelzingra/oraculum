import { applyLanguage } from '../src/i18n/currentLanguage'
import { expect, test, type Page } from '@playwright/test'
import { setupCalendar } from './calendar-support'
import { openProducts, openMarkets, openPantry, openShopping, withSummary, openProductCard, itemField, openBulk, openReceiptItem } from './helpers'
import { clampPage, matchesQuery, PAGE_SIZE, pageCountOf, slicePage } from '../src/pagination'
import { disambiguate, productLabel, purchaseLabel } from '../src/labels'

// Feature 044: estes testes rodam fora do navegador; o padrão ali é pt, e os textos esperados estão em inglês.
applyLanguage('en')

test('pagination helpers clamp and slice pages', () => {
  expect(PAGE_SIZE).toBe(20)
  expect(pageCountOf(0)).toBe(1)
  expect(pageCountOf(20)).toBe(1)
  expect(pageCountOf(21)).toBe(2)
  expect(clampPage(0, 50)).toBe(1)
  expect(clampPage(9, 50)).toBe(3)
  expect(clampPage(2, 0)).toBe(1)
  const items = Array.from({ length: 45 }, (_, index) => index)
  expect(slicePage(items, 1)).toHaveLength(20)
  expect(slicePage(items, 3)).toEqual([40, 41, 42, 43, 44])
  expect(slicePage(items, 9)).toEqual([40, 41, 42, 43, 44])
  expect(slicePage([], 1)).toEqual([])
})

test('matchesQuery ignores accents, case and surrounding spaces', () => {
  expect(matchesQuery('Pão Francês', 'pao')).toBe(true)
  expect(matchesQuery('Pão Francês', ' FRANCES ')).toBe(true)
  expect(matchesQuery('Arroz', '')).toBe(true)
  expect(matchesQuery('Arroz', 'feijao')).toBe(false)
})

test('labels never include IDs', () => {
  const product = { id: 'p-1', name: 'Arroz', category: 'GRAINS', unit: 'kg' } as never
  expect(productLabel(product)).not.toContain('p-1')
  expect(productLabel(product)).toContain('Arroz')
  const purchase = { id: 'x', date: '2026-01-02', store: { id: 's', name: 'Mercado' }, total: '10.50' } as never
  expect(purchaseLabel(purchase)).toBe('01/02/2026 — Mercado — R$ 10.50')
  const stores = [{ id: 'a', name: 'Loja' }, { id: 'b', name: 'Loja' }, { id: 'c', name: 'Outra' }]
  expect(disambiguate(stores, stores[0])).toBe('Loja (1 of 2)')
  expect(disambiguate(stores, stores[1])).toBe('Loja (2 of 2)')
  expect(disambiguate(stores, stores[2])).toBe('Outra')
})

// ---- Cupom grande (T003, T004) ----

const qrImage = 'tests/fixtures/receipt-qr.png'
const marketStore = { id: '00000000-0000-4000-8000-000000000001', name: 'Market' }

type ReceiptItem = { description: string; quantity: string; unit: string; unitPrice: string; suggestedProduct: null }

function receiptItem(description: string): ReceiptItem {
  return { description, quantity: '1', unit: 'UN', unitPrice: '4.99', suggestedProduct: null }
}

const bigReceipt = () => Array.from({ length: 200 }, (_, index) => receiptItem(`ZZQ ITEM ${String(index + 1).padStart(3, '0')}`))

async function openReceipt(page: Page, items: ReceiptItem[], products: Json[] = [], stores: Json[] = [marketStore]) {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (r) => r.fulfill({ json: { id: 'user', email: 'person@example.com' } }))
  await page.route('**/families/me', (r) => r.fulfill({ json: { id: 'family', name: 'Family' } }))
  await page.route('**/families/me/members', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/products', (r) => r.fulfill({ json: products }))
  await page.route('**/families/me/stores', (r) => r.fulfill({ json: stores }))
  await page.route('**/families/me/shopping-list/suggestions', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/receipt-imports', (r) => r.fulfill({ json: {
    accessKey: '35261212345678000195650010000001231123456784', issueDate: '2026-12-12',
    issuerName: 'MERCADO EXEMPLO LTDA', alreadyImported: false, items,
  } }))
  await page.route('**/families/me/purchases', (r) => r.fulfill({ json: [] }))
  await page.goto('/')
  await openShopping(page, 'Read receipt')
  await page.getByLabel('Take photo').setInputFiles(qrImage)
  await expect(page.getByTestId('receipt-line').first()).toBeVisible()
  await page.getByLabel('Receipt store').selectOption(`s:${(stores[0] as { id: string }).id}`)
}

async function expectNoHorizontalScroll(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
}

test.describe('US1 — receipt with 200 items', () => {
  test('shows 20 lines per page and keeps typed values across pages', async ({ page }) => {
    await openReceipt(page, bigReceipt())
    await expect(page.getByTestId('receipt-line')).toHaveCount(20)
    await expect(page.getByRole('status').filter({ hasText: 'Page 1 of 10' })).toBeVisible()
    await expect(page.getByText('200 items', { exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Previous page' })).toBeDisabled()
    await (await itemField(page, 1, 'quantity')).fill('7')
    await page.getByRole('button', { name: 'Next page' }).click()
    await expect(page.getByText('Page 2 of 10')).toBeVisible()
    await expect((await itemField(page, 21, 'quantity'))).toBeVisible()
    await expect(page.getByLabel('Receipt item 1 quantity')).toHaveCount(0)
    await page.getByRole('button', { name: 'Previous page' }).click()
    await expect((await itemField(page, 1, 'quantity'))).toHaveValue('7')
    await expectNoHorizontalScroll(page)
  })

  for (const width of [360, 390]) {
    test(`compact pagination control on a ${width}px phone`, async ({ page }) => {
      await openReceipt(page, bigReceipt())
      await page.setViewportSize({ width, height: 740 })
      const nav = page.getByRole('navigation', { name: 'Pagination' })
      const previous = page.getByRole('button', { name: 'Previous page' })
      const next = page.getByRole('button', { name: 'Next page' })
      await nav.scrollIntoViewIfNeeded()
      await expect(previous).toBeDisabled()
      await expect(nav.locator('.pagination-page-short')).toHaveText('1 of 10')
      await expect(nav.locator('.pagination-total')).toHaveText('200 items')
      const box = async (locator: typeof nav) => (await locator.boundingBox())!
      expect((await box(nav)).height).toBeLessThanOrEqual(48)
      expect((await box(previous)).width).toBe(44)
      expect((await box(next)).width).toBe(44)
      expect((await box(previous)).y).toBeCloseTo((await box(next)).y, 0)
      expect(await previous.evaluate((el) => getComputedStyle(el).opacity)).toBe('1')
      const nextX = (await box(next)).x
      for (let step = 0; step < 8; step++) await next.click()
      await expect(nav.getByRole('status')).toHaveText(/Page 9 of 10/)
      expect((await box(next)).x).toBeCloseTo(nextX, 0)
      await next.click()
      await expect(nav.getByRole('status')).toHaveText(/Page 10 of 10/)
      await expect(next).toBeDisabled()
      await expect(nav.locator('.pagination-page-short')).toHaveText('10 of 10')
      await expect(nav.locator('.pagination-total')).toHaveText('200 items')
      expect((await box(next)).x).toBeCloseTo(nextX, 0)
      expect((await box(nav)).height).toBeLessThanOrEqual(48)
      await expectNoHorizontalScroll(page)
    })
  }

  test('keeps text buttons on one line on a desktop screen', async ({ page }) => {
    await openReceipt(page, bigReceipt())
    await page.setViewportSize({ width: 1440, height: 900 })
    const previous = page.getByRole('button', { name: 'Previous page' })
    const next = page.getByRole('button', { name: 'Next page' })
    await previous.scrollIntoViewIfNeeded()
    await expect(previous).toContainText('Previous page')
    await expect(next).toContainText('Next page')
    await expect(previous.locator('.pagination-arrow')).toBeHidden()
    expect((await previous.boundingBox())!.y).toBeCloseTo((await next.boundingBox())!.y, 0)
    const total = (await page.getByRole('navigation', { name: 'Pagination' }).locator('.pagination-total').boundingBox())!
    const nextBox = (await next.boundingBox())!
    expect(total.x).toBeGreaterThanOrEqual(nextBox.x + nextBox.width)
  })

  test('focuses the list title after the next button on a phone', async ({ page }) => {
    await openReceipt(page, bigReceipt())
    await page.getByRole('button', { name: 'Next page' }).click()
    await expect(page.getByRole('status').filter({ hasText: 'Page 2 of 10' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Import receipt' })).toBeFocused()
  })

  test('the last page control stays clear of the bottom bar and the Read receipt button', async ({ page }) => {
    await openReceipt(page, bigReceipt())
    const nav = page.getByRole('navigation', { name: 'Pagination' })
    await nav.scrollIntoViewIfNeeded()
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
    const bar = page.locator('.sidebar')
    await expect(bar).toBeVisible()
    const navBox = (await nav.boundingBox())!
    const barBox = (await bar.boundingBox())!
    expect(navBox.y + navBox.height).toBeLessThanOrEqual(barBox.y)
    // Na conferência do cupom o botão "Read receipt" some; nada mais flutua sobre o controle.
    await expect(page.locator('.receipt-fab')).toBeHidden()
  })

  test('search combined with Other filter and global bulk selection', async ({ page }) => {
    await openReceipt(page, bigReceipt())
    await page.getByRole('button', { name: 'Next page' }).click()
    await openBulk(page)
    await page.getByLabel('Search receipt items').fill('zzq item 1')
    await expect(page.getByText('Page 1 of 5')).toBeVisible()
    await expect(page.getByText('Showing 100 of 200 items')).toBeVisible()
    await openBulk(page)
    await page.getByRole('button', { name: 'Select all matching' }).click()
    await expect(page.getByText('100 selected', { exact: true })).toBeVisible()
    await page.getByLabel('Bulk category').selectOption('beverages')
    await page.getByRole('button', { name: 'Apply to 100 selected items' }).click()
    await page.getByLabel('Search receipt items').fill('')
    await openBulk(page)
    await page.getByLabel('Show only items in Other').check()
    await expect(page.getByText('Showing 100 of 200 items')).toBeVisible()
    await page.getByLabel('Search receipt items').fill('zzq item 099')
    await expect(page.getByTestId('receipt-line')).toHaveCount(1)
    await page.getByLabel('Search receipt items').fill('nothing here')
    await expect(page.getByText('No items match.')).toBeVisible()
    await expect(page.getByRole('navigation', { name: 'Pagination' })).toHaveCount(0)
  })

  test('confirming with an invalid item on another page opens its page and focuses the field', async ({ page }) => {
    await openReceipt(page, bigReceipt())
    for (let step = 0; step < 6; step++) await page.getByRole('button', { name: 'Next page' }).click()
    await (await itemField(page, 121, 'quantity')).fill('')
    await page.getByLabel('Search receipt items').fill('zzq item 05')
    await page.getByRole('button', { name: 'Confirm purchase' }).click()
    await expect(page.getByText('Review the highlighted fields before confirming.')).toBeVisible()
    await expect(page.getByText('Page 7 of 10')).toBeVisible()
    await expect(page.getByLabel('Search receipt items')).toHaveValue('')
    await expect((await itemField(page, 121, 'quantity'))).toBeFocused()
  })
})

test.describe('US1 — grouped new product across pages', () => {
  test('group with lines on different pages is matched as a whole and errors open the first line', async ({ page }) => {
    const items = bigReceipt()
    items[0] = receiptItem('ZZQ GRUPO')
    items[150] = receiptItem('ZZQ GRUPO')
    await openReceipt(page, items)
    await (await itemField(page, 1, 'name for new product')).fill('')
    await page.getByLabel('Search receipt items').fill('zzq grupo')
    await expect(page.getByTestId('receipt-line')).toHaveCount(2)
    await openBulk(page)
    await page.getByRole('button', { name: 'Select all matching' }).click()
    await expect(page.getByText('1 selected', { exact: true })).toBeVisible()
    await page.getByLabel('Search receipt items').fill('')
    // A linha repetida do grupo conta como pronta e vai para o fim da lista, na última página.
    for (let step = 0; step < 9; step++) await page.getByRole('button', { name: 'Next page' }).click()
    await openReceiptItem(page, 151)
    await expect(page.getByText('Same new product as item 1')).toBeVisible()
    await page.getByRole('button', { name: 'Confirm purchase' }).click()
    await expect(page.getByText('Page 1 of 10')).toBeVisible()
    await expect((await itemField(page, 1, 'name for new product'))).toBeFocused()
  })
})

// ---- Mocks comuns das demais listas ----

type Json = Record<string, unknown>
type Mocks = {
  products?: Json[]
  stores?: Json[]
  purchases?: Json[]
  members?: Json[]
  pantry?: Json[]
  family?: Json
}

async function mockApp(page: Page, mocks: Mocks = {}) {
  const state = { products: mocks.products ?? [], stores: mocks.stores ?? [], purchases: mocks.purchases ?? [], members: mocks.members ?? [] }
  await page.setViewportSize({ width: 360, height: 740 })
  await page.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (r) => r.fulfill({ json: { id: 'user', email: 'person@example.com' } }))
  await page.route('**/families/me', (r) => r.fulfill({ json: mocks.family ?? { id: 'family', name: 'Family' } }))
  await page.route('**/families/me/members', (r) => r.fulfill({ json: state.members }))
  await page.route('**/families/me/products', (r) => r.fulfill({ json: state.products }))
  await page.route('**/families/me/stores', (r) => r.fulfill({ json: state.stores }))
  await page.route('**/families/me/purchases', (r) => r.fulfill({ json: state.purchases }))
  await page.route('**/families/me/pantry', (r) => r.fulfill({ json: mocks.pantry ?? [] }))
  await page.route('**/families/me/shopping-list/suggestions', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/products/*', (r) => {
    const id = r.request().url().split('/').pop()
    state.products = state.products.filter((item) => item.id !== id)
    return r.fulfill({ status: 204 })
  })
  await page.goto('/')
  return state
}

const uuid = (kind: number, n: number) => `00000000-0000-4000-8${kind}00-${String(n).padStart(12, '0')}`

// ---- Catálogo e despensa (T005) ----

test.describe('US2 — catalog and pantry', () => {
  const catalog = (count: number) => Array.from({ length: count }, (_, index) => ({
    id: uuid(1, index + 1), name: `Produto ${String(index + 1).padStart(2, '0')}`, category: 'other', unit: 'unidade',
  }))

  test('catalog paginates, searches without accents and adjusts the page after deleting the last item', async ({ page }) => {
    const products = catalog(41)
    products[7] = { ...products[7], name: 'Pão de Forma' }
    await mockApp(page, { products })
    await openProducts(page)
    await expect(page.locator('#products').getByRole('listitem')).toHaveCount(20)
    await expect(page.getByText('Page 1 of 3')).toBeVisible()
    await page.getByRole('button', { name: 'Next page' }).click()
    await page.getByRole('button', { name: 'Next page' }).click()
    await expect(page.getByText('Page 3 of 3')).toBeVisible()
    await expect(page.locator('#products').getByRole('listitem')).toHaveCount(1)
    await openProductCard(page, 'Produto 41, Other, ea')
    await page.getByRole('button', { name: 'Delete Produto 41, Other, ea' }).click()
    await page.getByRole('button', { name: 'Confirm delete Produto 41, Other, ea' }).click()
    await expect(page.getByText('Product deleted.')).toBeVisible()
    await expect(page.getByText('Page 2 of 2')).toBeVisible()
    await expect(page.locator('#products').getByRole('listitem')).toHaveCount(20)
    await page.getByLabel('Search products').fill('PAO')
    await expect(page.locator('#products').getByRole('listitem')).toHaveCount(1)
    await expect(page.getByText('1 item', { exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Next page' })).toHaveCount(0)
    await page.getByLabel('Search products').fill('zzz')
    await expect(page.getByText('No items match.')).toBeVisible()
  })

  test('short catalog has no page buttons and no total', async ({ page }) => {
    await mockApp(page, { products: catalog(3) })
    await openProducts(page)
    await expect(page.locator('#products').getByRole('listitem')).toHaveCount(3)
    await expect(page.getByRole('navigation', { name: 'Pagination' })).toHaveCount(0)
    await expect(page.getByText('3 items', { exact: true })).toHaveCount(0)
  })

  test('pantry combines status filter and search with pages', async ({ page }) => {
    const pantry = Array.from({ length: 45 }, (_, index) => ({
      productId: uuid(2, index + 1), name: index % 2 === 0 ? `Café ${index + 1}` : `Arroz ${index + 1}`,
      category: 'pantry_staples', unit: 'unidade', status: index % 3 === 0 ? 'running_low' : 'in_stock',
      adjusted: false, lastPurchaseDate: '2026-12-01',
    }))
    await mockApp(page, { pantry })
    await openPantry(page)
    await expect(page.getByText('Showing 45 of 45 products')).toBeVisible()
    await expect(page.getByText('Page 1 of 3')).toBeVisible()
    await page.getByRole('button', { name: 'Next page' }).click()
    await page.getByLabel('Search pantry').fill('cafe')
    await expect(page.getByText('Page 1 of 2')).toBeVisible()
    await expect(page.getByText('Showing 23 of 45 products')).toBeVisible()
    await page.getByRole('button', { name: /^Running low \d+$/ }).first().click()
    await expect(page.getByText(/Showing \d+ of 45 products/)).toBeVisible()
    await expect(page.getByText('Page 1 of 1')).toHaveCount(0)
    await page.getByLabel('Search pantry').fill('zzz')
    await expect(page.getByText('No items match.')).toBeVisible()
  })
})

// ---- Compras, mercados e outras listas (T006) ----

const lineItem = (n: number) => ({
  product: { id: uuid(1, n), name: `Item ${String(n).padStart(2, '0')}`, category: 'other', unit: 'unidade' },
  quantity: '1', unitPrice: '2.00',
})

test.describe('US3 — purchases, markets, family, recipes and bills', () => {
  test('purchase history paginates purchases and the items of one purchase', async ({ page }) => {
    const store = { id: uuid(3, 1), name: 'Market' }
    const purchases = Array.from({ length: 45 }, (_, index) => withSummary({
      id: uuid(4, index + 1), date: `2026-01-${String(index % 28 + 1).padStart(2, '0')}`, store,
      items: Array.from({ length: index === 0 ? 25 : 1 }, (_, n) => lineItem(n + 1)),
    }))
    await mockApp(page, { purchases, stores: [store] })
    await openShopping(page, 'Purchase history')
    const list = page.locator('#purchases')
    await expect(list.getByRole('heading', { name: 'Purchases' })).toBeVisible()
    await expect(list.getByText('Page 1 of 3', { exact: true })).toBeVisible()
    await expect(list.locator('.purchase-summary')).toHaveCount(20)
    await list.locator('.purchase-summary').first().click()
    await expect(list.getByText('Page 1 of 2', { exact: true })).toBeVisible()
    await expect(list.getByText('Item 21 —')).toHaveCount(0)
    await list.getByRole('button', { name: 'Next page' }).first().click()
    await expect(list.getByText('Item 21 —')).toBeVisible()
    await expectNoHorizontalScroll(page)
  })

  test('purchase history control stays above the bottom bar and the Read receipt button', async ({ page }) => {
    const store = { id: uuid(3, 1), name: 'Market' }
    const purchases = Array.from({ length: 45 }, (_, index) => withSummary({
      id: uuid(4, index + 1), date: `2026-01-${String(index % 28 + 1).padStart(2, '0')}`, store, items: [lineItem(1)],
    }))
    await mockApp(page, { purchases, stores: [store] })
    await openShopping(page, 'Purchase history')
    const nav = page.locator('#purchases').getByRole('navigation', { name: 'Pagination' }).last()
    await nav.scrollIntoViewIfNeeded()
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
    const fab = page.locator('.receipt-fab')
    await expect(fab).toBeVisible()
    const navBox = (await nav.boundingBox())!
    const bottom = navBox.y + navBox.height
    expect(bottom).toBeLessThanOrEqual((await fab.boundingBox())!.y)
    expect(bottom).toBeLessThanOrEqual((await page.locator('.sidebar').boundingBox())!.y)
  })

  test('markets paginate stores and the history of each store', async ({ page }) => {
    const stores = Array.from({ length: 45 }, (_, index) => ({ id: uuid(3, index + 1), name: `Loja ${String(index + 1).padStart(2, '0')}` }))
    const purchases = Array.from({ length: 25 }, (_, index) => withSummary({
      id: uuid(4, index + 1), date: `2026-02-${String(index + 1).padStart(2, '0')}`, store: stores[0], items: [lineItem(1)],
    }))
    await mockApp(page, { stores, purchases })
    await openMarkets(page)
    await expect(page.getByText('Page 1 of 3', { exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: /^Loja 21/ })).toHaveCount(0)
    await page.getByRole('button', { name: /^Loja 01/ }).click()
    await expect(page.getByRole('dialog').getByText('Page 1 of 2', { exact: true })).toBeVisible()
    await expectNoHorizontalScroll(page)
  })

  test('family members paginate', async ({ page }) => {
    const members = Array.from({ length: 45 }, (_, index) => ({
      id: uuid(5, index + 1), name: `Membro ${String(index + 1).padStart(2, '0')}`, responsible: false, primary: false, gender: 'UNSPECIFIED',
    }))
    await mockApp(page, { members })
    await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Settings', exact: true }).click()
    await expect(page.locator('#members').getByRole('listitem')).toHaveCount(20)
    await page.locator('#members').getByRole('button', { name: 'Next page' }).click()
    await expect(page.getByText('Membro 21')).toBeVisible()
    await expectNoHorizontalScroll(page)
  })

  test('recipes paginate and restart on a new search', async ({ page }) => {
    const recipes = Array.from({ length: 45 }, (_, index) => ({
      id: `r${index + 1}`, name: `Receita ${String(index + 1).padStart(2, '0')}`, prepMinutes: 20, difficulty: 'easy', servings: 2,
      availableCount: 1, missingCount: 0, ingredients: [], steps: [],
    }))
    await mockApp(page)
    await page.route('**/families/me/recipes/suggestions**', (r) => {
      const q = new URL(r.request().url()).searchParams.get('q')?.toLowerCase()
      return r.fulfill({ json: q ? recipes.filter((recipe) => recipe.name.toLowerCase().includes(q)) : recipes })
    })
    await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Recipes', exact: true }).click()
    await expect(page.getByText('Page 1 of 3')).toBeVisible()
    await page.getByRole('button', { name: 'Next page' }).click()
    await page.getByLabel('Search recipe or ingredient').fill('receita 1')
    await expect(page.getByText('Page 1 of 1')).toHaveCount(0)
    await expect(page.getByText('Showing 10 of 10 recipes')).toBeVisible()
    await expect(page.getByText('10 items', { exact: true })).toBeVisible()
  })

  test('bills paginate', async ({ page }) => {
    const bills = Array.from({ length: 45 }, (_, index) => ({ id: `b${index + 1}`, name: `Conta ${String(index + 1).padStart(2, '0')}`, dueDay: 5 }))
    await setupCalendar(page, { bills })
    await page.goto('/#calendar')
    const section = page.getByRole('region', { name: 'Bills' })
    await section.getByRole('button', { name: 'Bills (45)' }).click()
    await expect(section.getByText('Page 1 of 3')).toBeVisible()
    await section.getByRole('button', { name: 'Next page' }).click()
    await expect(section.getByText('Conta 21')).toBeVisible()
  })
})

// ---- Lista de compras (T007) ----

test.describe('US4 — shopping list completed group', () => {
  const entry = (n: number, status: 'necessary' | 'completed') => ({
    id: uuid(6, n), productId: uuid(1, n), name: `Item ${n}`, category: 'other', unit: 'unidade', status, fixed: false,
  })

  test('completed items start collapsed and the toggle keeps its state', async ({ page }) => {
    const list = [entry(1, 'necessary'), entry(2, 'completed'), entry(3, 'completed')]
    await mockApp(page)
    await page.route('**/families/me/shopping-list', (r) => r.fulfill({ json: list }))
    await openShopping(page, 'Shopping list')
    const toggle = page.getByRole('button', { name: 'Completed (2)' })
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await expect(page.getByRole('region', { name: 'Completed items' }).getByRole('listitem')).toHaveCount(0)
    await expect(page.getByRole('region', { name: 'Needed items' }).getByRole('listitem')).toHaveCount(1)
    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await expect(page.getByRole('region', { name: 'Completed items' }).getByRole('listitem')).toHaveCount(2)
    await expect(page.getByRole('region', { name: 'Completed items' }).getByRole('checkbox', { checked: true })).toHaveCount(2)
    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await expectNoHorizontalScroll(page)
  })

  test('without completed items there is no toggle', async ({ page }) => {
    await mockApp(page)
    await page.route('**/families/me/shopping-list', (r) => r.fulfill({ json: [entry(1, 'necessary')] }))
    await openShopping(page, 'Shopping list')
    await expect(page.getByRole('button', { name: /^Completed/ })).toHaveCount(0)
    await expect(page.getByText('No completed items.')).toBeVisible()
  })
})

// ---- Varredura sem ID e demais regras de tela (T008, T009) ----

/** Falha se algum UUID aparecer no texto visível, nas opções, nos aria-label ou nos títulos (SC-003). */
async function expectNoIds(page: Page) {
  const leaks = await page.evaluate(() => {
    const re = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i
    const found: string[] = []
    if (re.test(document.body.innerText)) found.push('text')
    document.querySelectorAll('option').forEach((option) => { if (re.test(option.textContent ?? '')) found.push(`option: ${option.textContent}`) })
    document.querySelectorAll('[aria-label], [title]').forEach((element) => {
      const value = `${element.getAttribute('aria-label') ?? ''} ${element.getAttribute('title') ?? ''}`
      if (re.test(value)) found.push(`label: ${value}`)
    })
    return found
  })
  expect(leaks).toEqual([])
}

test.describe('US5 — no technical IDs on screen', () => {
  const stores = [{ id: uuid(3, 1), name: 'Market' }, { id: uuid(3, 2), name: 'Market' }, { id: uuid(3, 3), name: 'Corner' }]
  const milk = { id: uuid(1, 1), name: 'Milk', category: 'dairy_eggs_deli', unit: 'litro' }
  const milkTwin = { id: uuid(1, 2), name: 'Milk', category: 'dairy_eggs_deli', unit: 'litro' }
  const purchases = [0, 1, 2].map((n) => withSummary({
    id: uuid(4, n + 1), date: '2026-01-05', store: stores[n % 2],
    items: [{ product: milk, quantity: '1.000', unitPrice: '3.00' }, { product: milkTwin, quantity: '1.000', unitPrice: '3.00' }],
  }))
  const members = [
    { id: uuid(5, 1), name: 'Alex', responsible: true, primary: true, gender: 'UNSPECIFIED' },
    { id: uuid(5, 2), name: 'Alex', responsible: true, primary: false, gender: 'UNSPECIFIED' },
  ]

  test('family with namesakes shows "(i de n)" and no IDs', async ({ page }) => {
    await mockApp(page, { members, family: { id: uuid(7, 1), name: 'Family' } })
    await page.goto('/#family')
    await expect(page.getByText('Alex (1 of 2)', { exact: true })).toBeVisible()
    await expect(page.getByText('Alex (2 of 2)', { exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: /^Alex \(1 of 2\)/ })).toContainText('Primary responsible')
    await expect(page.getByText('Family ID')).toHaveCount(0)
    await page.getByRole('button', { name: /^Alex \(2 of 2\)/ }).click()
    await page.getByRole('button', { name: 'Edit Alex (2 of 2)' }).click()
    await expect(page.getByLabel('Edit member name Alex (2 of 2)')).toBeVisible()
    await expectNoIds(page)
  })

  test('markets and purchases with duplicate data show no IDs', async ({ page }) => {
    await mockApp(page, { stores, purchases, products: [milk, milkTwin] })
    await page.goto('/#markets')
    await expect(page.getByRole('button', { name: /^Market \(1 of 2\)/ })).toBeVisible()
    await expect(page.getByRole('button', { name: /^Market \(2 of 2\)/ })).toBeVisible()
    await page.getByRole('button', { name: /^Market \(2 of 2\)/ }).click()
    await page.getByRole('button', { name: 'Edit Market (2 of 2)' }).click()
    await expectNoIds(page)
    await page.getByRole('button', { name: 'Cancel store changes' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click()
    await page.getByRole('button', { name: /^Market \(1 of 2\)/ }).click()
    await page.getByRole('button', { name: 'Delete Market (1 of 2)' }).click()
    await expect(page.getByRole('button', { name: 'Confirm delete Market (1 of 2)' })).toBeVisible()
    await expectNoIds(page)
    await page.keyboard.press('Escape')

    await openShopping(page, 'Purchase history')
    await page.locator('#purchases .purchase-summary').first().click()
    await expect(page.locator('#purchases').getByRole('button', { name: 'Edit purchase 01/05/2026 — Market — R$ 6.00' }).first()).toBeVisible()
    await page.locator('#purchases').getByRole('button', { name: /^Edit purchase/ }).first().click()
    await expect(page.locator('#purchases').getByRole('form')).toHaveAccessibleName('Edit purchase 01/05/2026 — Market — R$ 6.00')
    await expectNoIds(page)
    await expect(page.getByRole('combobox', { name: 'Edit purchase store' }).locator('option')).toContainText(['Select a store', 'Market (1 of 2)', 'Market (2 of 2)', 'Corner'])
    await expect(page.getByRole('combobox', { name: 'Edit purchase product 1' })).toHaveValue('Milk')
  })

  test('catalog, pantry, manual purchase and receipt review show no IDs', async ({ page }) => {
    await mockApp(page, {
      stores, products: [milk, milkTwin],
      pantry: [{ productId: milk.id, name: 'Milk', category: 'dairy_eggs_deli', unit: 'litro', status: 'in_stock', adjusted: false, lastPurchaseDate: '2026-01-01' }],
    })
    await openProducts(page)
    await expectNoIds(page)
    await openShopping(page, 'Manual purchase')
    await expectNoIds(page)
    await openPantry(page)
    await expectNoIds(page)
  })

  test('receipt review shows no IDs in store and product choices', async ({ page }) => {
    await openReceipt(page, [receiptItem('ZZQ ITEM 001')], [milk, milkTwin], stores)
    await expectNoIds(page)
    await expect(page.getByLabel('Receipt store').locator('option')).toContainText(['Select a store', 'Market (1 of 2)', 'Market (2 of 2)', 'Corner'])
  })
})

test.describe('Long lists — states', () => {
  test('a load error shows no empty list, no "Page 0 of 0" and no pagination', async ({ page }) => {
    await mockApp(page)
    await page.route('**/families/me/products', (r) => r.fulfill({ status: 500 }))
    await openProducts(page)
    await expect(page.locator('#products').getByRole('alert')).toBeVisible()
    await expect(page.getByText('No products yet.')).toHaveCount(0)
    await expect(page.getByText('Page 0 of 0')).toHaveCount(0)
    await expect(page.getByRole('navigation', { name: 'Pagination' })).toHaveCount(0)
    await expect(page.getByLabel('Search products')).toHaveCount(0)
  })

  test('changing section restarts search and page', async ({ page }) => {
    const products = Array.from({ length: 45 }, (_, index) => ({
      id: uuid(1, index + 1), name: `Produto ${String(index + 1).padStart(2, '0')}`, category: 'other', unit: 'unidade',
    }))
    await mockApp(page, { products })
    await openProducts(page)
    await page.getByRole('button', { name: 'Next page' }).click()
    await expect(page.getByText('Page 2 of 3')).toBeVisible()
    await openPantry(page)
    await openProducts(page)
    await expect(page.getByText('Page 1 of 3')).toBeVisible()
    await page.getByLabel('Search products').fill('produto 4')
    await openPantry(page)
    await openProducts(page)
    await expect(page.getByLabel('Search products')).toHaveValue('')
  })

  test('a short list has no total and no buttons, and shows the total only while searching', async ({ page }) => {
    const products = Array.from({ length: 5 }, (_, index) => ({ id: uuid(1, index + 1), name: `Item ${index + 1}`, category: 'other', unit: 'unidade' }))
    await mockApp(page, { products })
    await openProducts(page)
    await expect(page.getByText('5 items', { exact: true })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Next page' })).toHaveCount(0)
    await page.getByLabel('Search products').fill('item')
    await expect(page.getByText('5 items', { exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Next page' })).toHaveCount(0)
  })
})
