import { expect, test, type Page, type Route } from '@playwright/test'
import { chooseProduct, itemField, openReceiptItem, openShopping, withSummary } from './helpers'

const qrImage = 'tests/fixtures/receipt-qr.png'
const thermalQrImage = 'tests/fixtures/receipt-qr-thermal.png'
const accessKey = '35261212345678000195650010000001231123456784'
const store = { id: '00000000-0000-4000-8000-000000000001', name: 'Market' }
const rice = { id: '00000000-0000-4000-8000-000000000011', name: 'Rice', category: 'pantry_staples', unit: 'unidade' }
const banana = { id: '00000000-0000-4000-8000-000000000012', name: 'Banana', category: 'produce', unit: 'quilograma' }
const coffee = { id: '00000000-0000-4000-8000-000000000013', name: 'Coffee', category: 'pantry_staples', unit: 'grama' }
const brownRice = { id: '00000000-0000-4000-8000-000000000014', name: 'Brown rice', category: 'pantry_staples', unit: 'unidade' }
const products = [rice, banana, coffee, brownRice]

type Item = { description: string; quantity: string; unit: string; unitPrice: string; suggestedProduct: typeof rice | null; matchSource?: 'description' | 'gtin' | 'similarity' }

const items: Item[] = [
  { description: 'ARROZ TIPO 1 5KG', quantity: '1', unit: 'UN', unitPrice: '24.90', suggestedProduct: null },
  { description: 'BANANA PRATA KG', quantity: '1.2345', unit: 'KG', unitPrice: '5.99', suggestedProduct: null },
  { description: 'CAFE TORRADO 500G', quantity: '2', unit: 'PCT', unitPrice: '18.4567', suggestedProduct: null },
  { description: 'ARROZ TIPO 1 5KG', quantity: '1', unit: 'UN', unitPrice: '1024.90', suggestedProduct: null },
]

function draft(overrides: Partial<{ alreadyImported: boolean; items: Item[] }> = {}) {
  return { accessKey, issueDate: '2026-12-12', issuerName: 'MERCADO EXEMPLO LTDA', alreadyImported: false, items, ...overrides }
}

type Body = {
  date: string
  storeId?: string
  newStore?: { name: string }
  newProducts?: { key: string; name: string; category: string; unit: string }[]
  accessKey?: string
  items: { productId?: string; newProductKey?: string; quantity: string; unitPrice: string; receiptDescription?: string }[]
}

/** Responde como o backend: a compra criada com os produtos e a loja escolhidos. */
function created(body: Body) {
  const newProducts = new Map((body.newProducts ?? []).map((product, index) => [product.key, {
    id: `00000000-0000-4000-8000-0000000001${String(index).padStart(2, '0')}`,
    name: product.name, category: product.category, unit: product.unit,
  }]))
  return withSummary({
    id: '00000000-0000-4000-8000-000000000099',
    date: body.date,
    store: body.storeId ? store : { id: '00000000-0000-4000-8000-000000000098', name: body.newStore!.name },
    items: body.items.map((item) => ({
      product: item.productId ? products.find((product) => product.id === item.productId) : newProducts.get(item.newProductKey!),
      quantity: item.quantity,
      unitPrice: item.unitPrice,
    })),
  })
}

async function setup(page: Page, options: { draft?: (route: Route) => Promise<void> } = {}) {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (r) => r.fulfill({ json: { id: 'user', email: 'person@example.com' } }))
  await page.route('**/families/me', (r) => r.fulfill({ json: { id: 'family', name: 'Family' } }))
  await page.route('**/families/me/members', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/products', (r) => r.fulfill({ json: products }))
  await page.route('**/families/me/stores', (r) => r.fulfill({ json: [store] }))
  await page.route('**/families/me/shopping-list/suggestions', (route) => route.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list', (r) => r.fulfill({ json: [] }))
  const drafts: string[] = []
  const writes: Body[] = []
  await page.route('**/families/me/receipt-imports', async (route) => {
    drafts.push((route.request().postDataJSON() as { qrCode: string }).qrCode)
    if (options.draft) return options.draft(route)
    return route.fulfill({ json: draft() })
  })
  await page.route('**/families/me/purchases', (route) => {
    if (route.request().method() === 'GET') return route.fulfill({ json: [] })
    const body = route.request().postDataJSON() as Body
    writes.push(body)
    return route.fulfill({ status: 201, json: created(body) })
  })
  await page.goto('/')
  await openShopping(page, 'Read receipt')
  return { drafts, writes }
}

async function line(page: Page, index: number) {
  await openReceiptItem(page, index + 1)
  return page.locator(`[data-line-id="${index}"]`)
}

/** Feature 034: itens sem associação vêm marcados; estes testes da 017 associam ou criam à mão. */
async function unmark(page: Page, ...indexes: number[]) {
  for (const index of indexes) { await openReceiptItem(page, index + 1); await (await line(page, index)).getByRole('checkbox', { name: 'Create new product' }).uncheck() }
}

async function expectNoHorizontalScroll(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
}

test.describe('US1 — import a receipt by its QR code', () => {
  test('reads the camera photo, reviews every line and confirms only what was reviewed', async ({ page }) => {
    const { drafts, writes } = await setup(page)
    await page.getByLabel('Take photo').setInputFiles(qrImage)
    await expect(page.getByTestId('receipt-line')).toHaveCount(4)
    expect(drafts).toHaveLength(1)
    expect(drafts[0]).toContain(`p=${accessKey}|2|1|1|`)
    expect(writes).toHaveLength(0)
    await expectNoHorizontalScroll(page)

    await expect(page.getByLabel('Receipt purchase date')).toHaveValue('2026-12-12')
    await page.getByLabel('Receipt store').selectOption(`s:${store.id}`)
    await openReceiptItem(page, 1)
    await expect((await line(page, 0)).getByText('Receipt: 1 UN × R$ 24.90')).toBeVisible()
    await unmark(page, 0, 1, 2)

    // Unidade equivalente: valores do cupom preenchidos.
    await chooseProduct((await itemField(page, 1, 'product')), 'Rice')
    await expect((await itemField(page, 1, 'quantity'))).toHaveValue('1')
    await expect((await itemField(page, 1, 'unit price'))).toHaveValue('24,90')

    // Casas decimais além do limite: valor exato exibido e marcado inválido, sem arredondar.
    await chooseProduct((await itemField(page, 2, 'product')), 'Banana')
    await expect((await itemField(page, 2, 'quantity'))).toHaveValue('1,2345')
    await expect((await itemField(page, 2, 'quantity'))).toHaveAttribute('aria-invalid', 'true')

    // Unidade não equivalente (Feature 087): quantidade 1 e total do item preenchidos, com o cupom como referência.
    await chooseProduct((await itemField(page, 3, 'product')), 'Coffee')
    await expect((await itemField(page, 3, 'quantity'))).toHaveValue('1')
    await expect((await itemField(page, 3, 'unit price'))).toHaveValue('36,91')
    await expect((await line(page, 2)).getByText(/receipt unit \(PCT\) differs/)).toBeVisible()
    await expect((await line(page, 2)).getByText('Receipt: 2 PCT × R$ 18.4567')).toBeVisible()

    // Linha repetida continua como item separado; a confirmação não sai com campos inválidos.
    await chooseProduct((await itemField(page, 4, 'product')), 'Rice')
    await page.getByRole('button', { name: 'Confirm purchase' }).click()
    await expect(page.getByText('Review the highlighted fields before confirming.')).toBeVisible()
    expect(writes).toHaveLength(0)

    await (await itemField(page, 2, 'quantity')).fill('1,234')
    await (await itemField(page, 3, 'quantity')).fill('2')
    await (await itemField(page, 3, 'unit price')).fill('18,45')
    await page.getByRole('button', { name: 'Confirm purchase' }).click()
    await expect(page.getByText('Purchase imported from the receipt.')).toBeVisible()
    expect(writes).toEqual([{
      date: '2026-12-12',
      storeId: store.id,
      accessKey,
      receiptTotal: '1094.09',
      items: [
        { productId: rice.id, quantity: '1', unitPrice: '24.90', receiptDescription: 'ARROZ TIPO 1 5KG' },
        { productId: banana.id, quantity: '1.234', unitPrice: '5.99', receiptDescription: 'BANANA PRATA KG' },
        { productId: coffee.id, quantity: '2', unitPrice: '18.45', receiptDescription: 'CAFE TORRADO 500G' },
        { productId: rice.id, quantity: '1', unitPrice: '1024.90', receiptDescription: 'ARROZ TIPO 1 5KG' },
      ],
    }])
    await expect(page.getByTestId('receipt-line')).toHaveCount(0)
  })

  // QR sintético com falhas de impressão térmica (furos e riscos nos módulos), como em cupons reais amassados.
  test('reads a QR code with thermal printing gaps', async ({ page }) => {
    const { drafts } = await setup(page)
    await page.getByLabel('Take photo').setInputFiles(thermalQrImage)
    await expect(page.getByTestId('receipt-line')).toHaveCount(4)
    expect(drafts).toHaveLength(1)
    expect(drafts[0]).toContain(`p=${accessKey}|2|1|1|`)
  })
})
