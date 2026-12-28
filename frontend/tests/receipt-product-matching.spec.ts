import { expect, test, type Page } from '@playwright/test'
import { chooseProduct, openShopping, withSummary, itemField, openReceiptItem, openBulk } from './helpers'

// Feature 036: ligação automática de itens do cupom a produtos, com mocks e viewport de celular.

const qrImage = 'tests/fixtures/receipt-qr.png'
const accessKey = '35261212345678000195650010000001231123456784'
const store = { id: '00000000-0000-4000-8000-000000000001', name: 'Market' }
const rice = { id: '00000000-0000-4000-8000-000000000011', name: 'Rice', category: 'pantry_staples', unit: 'unidade' }
const banana = { id: '00000000-0000-4000-8000-000000000012', name: 'Banana', category: 'produce', unit: 'unidade' }
const coffee = { id: '00000000-0000-4000-8000-000000000013', name: 'Coffee', category: 'pantry_staples', unit: 'unidade' }
const brownRice = { id: '00000000-0000-4000-8000-000000000014', name: 'Brown rice', category: 'pantry_staples', unit: 'unidade' }
const products = [rice, banana, coffee, brownRice]

type Product = typeof rice
type Source = 'description' | 'gtin' | 'similarity'
type Item = {
  description: string; quantity: string; unit: string; unitPrice: string
  suggestedProduct: Product | null; gtin: string | null; matchSource: Source | null
}
type Body = {
  date: string
  storeId?: string
  newProducts?: { key: string; name: string; category: string; unit: string }[]
  items: { productId?: string; newProductKey?: string; quantity: string; unitPrice: string; receiptDescription?: string; receiptGtin?: string }[]
}

function item(description: string, suggestedProduct: Product | null = null, matchSource: Source | null = null,
  gtin: string | null = null): Item {
  return { description, quantity: '1', unit: 'UN', unitPrice: '4.99', suggestedProduct, gtin, matchSource }
}

function created(body: Body) {
  const newProducts = new Map((body.newProducts ?? []).map((product, index) => [product.key, {
    id: `00000000-0000-4000-8000-0000000001${String(index % 100).padStart(2, '0')}`,
    name: product.name, category: product.category, unit: product.unit,
  }]))
  return withSummary({
    id: '00000000-0000-4000-8000-000000000099',
    date: body.date,
    store,
    items: body.items.map((entry) => ({
      product: entry.productId ? products.find((product) => product.id === entry.productId) : newProducts.get(entry.newProductKey!),
      quantity: entry.quantity,
      unitPrice: entry.unitPrice,
    })),
  })
}

async function setup(page: Page, items: Item[]) {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (r) => r.fulfill({ json: { id: 'user', email: 'person@example.com' } }))
  await page.route('**/families/me', (r) => r.fulfill({ json: { id: 'family', name: 'Family' } }))
  await page.route('**/families/me/members', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/products', (r) => r.fulfill({ json: products }))
  await page.route('**/families/me/stores', (r) => r.fulfill({ json: [store] }))
  await page.route('**/families/me/shopping-list', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/receipt-imports', (route) => route.fulfill({ json: {
    accessKey, issueDate: '2026-12-12', issuerName: 'MERCADO EXEMPLO LTDA', alreadyImported: false, items,
  } }))
  const writes: Body[] = []
  await page.route('**/families/me/purchases', (route) => {
    if (route.request().method() === 'GET') return route.fulfill({ json: [] })
    const body = route.request().postDataJSON() as Body
    writes.push(body)
    return route.fulfill({ status: 201, json: created(body) })
  })
  await page.goto('/')
  await openShopping(page, 'Read receipt')
  await page.getByLabel('Choose from gallery').setInputFiles(qrImage)
  await expect(page.getByTestId('receipt-line').first()).toBeVisible()
  return { writes }
}

async function line(page: Page, index: number) {
  await openReceiptItem(page, index + 1)
  return page.locator(`[data-line-id="${index}"]`)
}

async function expectNoHorizontalScroll(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
}

const gtinRice = '07890000000017'
const gtinBanana = '07890000000031'

const matched = [
  item('ARROZ TIPO 1 5KG', rice, 'description', gtinRice),
  item('BANANA PRATA KG', banana, 'gtin', gtinBanana),
  item('CAFE TORRADO 500G', coffee, 'similarity'),
  item('BROWN RICE'),
]

test.describe('US1 a US3 — linked items and their origin', () => {
  test('shows the origin of each link, lets the person swap it and sends the receipt gtin', async ({ page }) => {
    const { writes } = await setup(page, matched)
    await expect((await itemField(page, 1, 'product'))).toHaveValue('Rice')
    await expect((await line(page, 0)).getByText('Product from a previous import')).toBeVisible()
    await expect((await itemField(page, 2, 'product'))).toHaveValue('Banana')
    await expect((await line(page, 1)).getByText('Matched by barcode')).toBeVisible()
    await expect((await itemField(page, 3, 'product'))).toHaveValue('Coffee')
    await expect((await line(page, 2)).getByText('Matched by similar name')).toBeVisible()
    await expect((await itemField(page, 4, 'product'))).toHaveValue('Brown rice')
    await expect((await line(page, 3)).getByText('Same name as existing product')).toBeVisible()
    await expect((await itemField(page, 3, 'quantity'))).toHaveValue('1')
    await expectNoHorizontalScroll(page)

    // Trocar o produto apaga o selo e vale a escolha; "Create with other data" também.
    await chooseProduct((await itemField(page, 3, 'product')), 'Rice')
    await expect((await line(page, 2)).getByText('Matched by similar name')).toHaveCount(0)
    await (await line(page, 3)).getByRole('button', { name: 'Create with other data' }).click()
    await expect(page.getByLabel('New product name')).toHaveValue('Brown rice')
    await page.getByLabel('New product name').fill('Brown rice special')
    await page.getByLabel('New product category').selectOption('pantry_staples')
    await page.getByRole('button', { name: 'Create product' }).click()
    await expect((await line(page, 3)).getByText('Same name as existing product')).toHaveCount(0)

    await page.getByLabel('Receipt store').selectOption(`s:${store.id}`)
    await (await itemField(page, 4, 'quantity')).fill('1')
    await (await itemField(page, 4, 'unit price')).fill('4,99')
    await page.getByRole('button', { name: 'Confirm purchase' }).click()
    await expect(page.getByText('Purchase imported from the receipt.')).toBeVisible()
    expect(writes[0].items.map((entry) => entry.receiptGtin)).toEqual([gtinRice, gtinBanana, undefined, undefined])
    expect(writes[0].items[2].productId).toBe(rice.id)
    expect(writes[0].newProducts).toHaveLength(1)
  })

  test('confirms a 200 item receipt with automatic links without any action per item', async ({ page }) => {
    const many = Array.from({ length: 200 }, (_, index) => item(`PRODUTO ${index + 1}`, rice, 'similarity'))
    const { writes } = await setup(page, many)
    await expect(page.getByTestId('receipt-line')).toHaveCount(20)
    await expect(page.getByText('Page 1 of 10')).toBeVisible()
    await page.getByLabel('Receipt store').selectOption(`s:${store.id}`)
    await page.getByRole('button', { name: 'Confirm purchase' }).click()
    await expect(page.getByText('Purchase imported from the receipt.')).toBeVisible()
    expect(writes[0].items).toHaveLength(200)
    expect(writes[0].items.every((entry) => entry.productId === rice.id)).toBe(true)
  })
})

test.describe('US4 — unique product names', () => {
  const prefix = 'LEITE INTEGRAL PIRACANJUBA PREMIUM EXTRA CREMOSO CAIXA'

  test('two groups with the same suggested name share one new product', async ({ page }) => {
    const { writes } = await setup(page, [item(`${prefix} 1L`), item(`${prefix} 2L`)])
    await openBulk(page)
    await openReceiptItem(page, 1)
    await expect(page.getByLabel(/^Select item \d+$/)).toHaveCount(1)
    await expect((await itemField(page, 2, 'product'))).not.toHaveValue('')
    await expect(page.locator('.receipt-summary')).toContainText('1 new product')
    await page.getByLabel('Receipt store').selectOption(`s:${store.id}`)
    await page.getByRole('button', { name: 'Confirm purchase' }).click()
    await expect(page.getByText('Purchase imported from the receipt.')).toBeVisible()
    expect(writes[0].newProducts).toHaveLength(1)
    expect(writes[0].items.map((entry) => entry.newProductKey)).toEqual([writes[0].newProducts![0].key, writes[0].newProducts![0].key])
  })

  test('an edited name that repeats an existing product is flagged and blocks the confirmation', async ({ page }) => {
    const { writes } = await setup(page, [item('LEITE UHT'), item('PAO FRANCES')])
    await page.getByLabel('Receipt store').selectOption(`s:${store.id}`)
    await (await itemField(page, 1, 'name for new product')).fill('  rice ')
    await page.getByRole('button', { name: 'Confirm purchase' }).click()
    await expect(page.getByText('A product named this already exists.')).toBeVisible()
    await expect((await itemField(page, 1, 'name for new product'))).toHaveAttribute('aria-invalid', 'true')
    expect(writes).toHaveLength(0)
    await expectNoHorizontalScroll(page)

    // Repetir o nome de outro produto novo também bloqueia.
    await (await itemField(page, 1, 'name for new product')).fill('pão frances')
    await (await itemField(page, 2, 'name for new product')).fill('Pao Frances')
    await page.getByRole('button', { name: 'Confirm purchase' }).click()
    await expect(page.getByText('A product named this already exists.')).toHaveCount(1)
    await expect((await itemField(page, 2, 'name for new product'))).toHaveAttribute('aria-invalid', 'true')
    expect(writes).toHaveLength(0)

    await (await itemField(page, 1, 'name for new product')).fill('Leite')
    await page.getByRole('button', { name: 'Confirm purchase' }).click()
    await expect(page.getByText('Purchase imported from the receipt.')).toBeVisible()
    expect(writes).toHaveLength(1)
  })
})
