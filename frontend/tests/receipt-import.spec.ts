import { expect, test, type Page, type Route } from '@playwright/test'
import { openShopping, withSummary } from './helpers'

const qrImage = 'tests/fixtures/receipt-qr.png'
const noQrImage = 'tests/fixtures/receipt-no-qr.png'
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
  await openShopping(page)
  return { drafts, writes }
}

function line(page: Page, index: number) {
  return page.getByTestId('receipt-line').nth(index)
}

/** Feature 034: itens sem associação vêm marcados; estes testes da 017 associam ou criam à mão. */
async function unmark(page: Page, ...indexes: number[]) {
  for (const index of indexes) await line(page, index).getByRole('checkbox', { name: 'Create new product' }).uncheck()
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
    await expect(line(page, 0).getByText('Receipt: 1 UN × R$ 24,90')).toBeVisible()
    await unmark(page, 0, 1, 2)

    // Unidade equivalente: valores do cupom preenchidos.
    await page.getByLabel('Receipt item 1 product').selectOption(`p:${rice.id}`)
    await expect(page.getByLabel('Receipt item 1 quantity')).toHaveValue('1')
    await expect(page.getByLabel('Receipt item 1 unit price')).toHaveValue('24,90')

    // Casas decimais além do limite: valor exato exibido e marcado inválido, sem arredondar.
    await page.getByLabel('Receipt item 2 product').selectOption(`p:${banana.id}`)
    await expect(page.getByLabel('Receipt item 2 quantity')).toHaveValue('1,2345')
    await expect(page.getByLabel('Receipt item 2 quantity')).toHaveAttribute('aria-invalid', 'true')

    // Unidade não equivalente: campos vazios e o cupom como referência.
    await page.getByLabel('Receipt item 3 product').selectOption(`p:${coffee.id}`)
    await expect(page.getByLabel('Receipt item 3 quantity')).toHaveValue('')
    await expect(page.getByLabel('Receipt item 3 unit price')).toHaveValue('')
    await expect(line(page, 2).getByText(/receipt unit \(PCT\) differs/)).toBeVisible()
    await expect(line(page, 2).getByText('Receipt: 2 PCT × R$ 18,4567')).toBeVisible()

    // Linha repetida continua como item separado; a confirmação não sai com campos inválidos.
    await page.getByLabel('Receipt item 4 product').selectOption(`p:${rice.id}`)
    await page.getByRole('button', { name: 'Confirm purchase' }).click()
    await expect(page.getByText('Review the highlighted fields before confirming.')).toBeVisible()
    expect(writes).toHaveLength(0)

    await page.getByLabel('Receipt item 2 quantity').fill('1,234')
    await page.getByLabel('Receipt item 3 quantity').fill('2')
    await page.getByLabel('Receipt item 3 unit price').fill('18,45')
    await page.getByRole('button', { name: 'Confirm purchase' }).click()
    await expect(page.getByText('Purchase imported from the receipt.')).toBeVisible()
    expect(writes).toEqual([{
      date: '2026-12-12',
      storeId: store.id,
      accessKey,
      items: [
        { productId: rice.id, quantity: '1', unitPrice: '24.90', receiptDescription: 'ARROZ TIPO 1 5KG' },
        { productId: banana.id, quantity: '1.234', unitPrice: '5.99', receiptDescription: 'BANANA PRATA KG' },
        { productId: coffee.id, quantity: '2', unitPrice: '18.45', receiptDescription: 'CAFE TORRADO 500G' },
        { productId: rice.id, quantity: '1', unitPrice: '1024.90', receiptDescription: 'ARROZ TIPO 1 5KG' },
      ],
    }])
    await expect(page.getByTestId('receipt-line')).toHaveCount(0)
  })

  test('warns about an already imported receipt and cancels without saving', async ({ page }) => {
    const { writes } = await setup(page, { draft: (route) => route.fulfill({ json: draft({ alreadyImported: true }) }) })
    await page.getByLabel('Choose from gallery').setInputFiles(qrImage)
    await expect(page.getByText('This receipt was already imported. Confirming will create another purchase.')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Confirm purchase' })).toBeEnabled()
    await page.getByLabel('Receipt store').selectOption(`s:${store.id}`)
    await page.getByRole('button', { name: 'Cancel import' }).click()
    await expect(page.getByTestId('receipt-line')).toHaveCount(0)
    await expect(page.getByLabel('Take photo')).toBeAttached()
    expect(writes).toHaveLength(0)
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

test.describe('US2 — receipts that cannot be imported', () => {
  test('a photo without a QR code offers manual registration without consulting', async ({ page }) => {
    const { drafts, writes } = await setup(page)
    await page.getByLabel('Choose from gallery').setInputFiles(noQrImage)
    await expect(page.getByText('Could not read the QR code in this photo.')).toBeVisible()
    expect(drafts).toHaveLength(0)
    await expect(page.getByRole('button', { name: 'Try again' })).toHaveCount(0)
    await page.getByRole('button', { name: 'Register manually' }).click()
    await expect(page.getByLabel('Purchase date')).toBeFocused()
    expect(writes).toHaveLength(0)
  })

  test('an unsupported receipt shows its reason and no retry', async ({ page }) => {
    const { writes } = await setup(page, {
      draft: (route) => route.fulfill({ status: 422, json: { code: 'RECEIPT_UNSUPPORTED', error: 'Cupom não suportado.' } }),
    })
    await page.getByLabel('Take photo').setInputFiles(qrImage)
    await expect(page.getByText(/This receipt is not supported/)).toBeVisible()
    await expect(page.getByRole('button', { name: 'Try again' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Register manually' })).toBeVisible()
    expect(writes).toHaveLength(0)
  })

  test('a failed SEFAZ lookup can be retried', async ({ page }) => {
    let attempts = 0
    const { drafts, writes } = await setup(page, {
      draft: (route) => ++attempts === 1
        ? route.fulfill({ status: 502, json: { code: 'RECEIPT_LOOKUP_FAILED', error: 'Falha.' } })
        : route.fulfill({ json: draft() }),
    })
    await page.getByLabel('Take photo').setInputFiles(qrImage)
    await expect(page.getByText('Could not look up this receipt at SEFAZ right now.')).toBeVisible()
    await page.getByRole('button', { name: 'Try again' }).click()
    await expect(page.getByTestId('receipt-line')).toHaveCount(4)
    expect(drafts).toHaveLength(2)
    expect(drafts[1]).toBe(drafts[0])
    expect(writes).toHaveLength(0)
  })
})

test.describe('US3 — products suggested from previous imports', () => {
  test('prefills the suggested product and sends the product the person chose', async ({ page }) => {
    const suggested = items.map((item, index) => index === 0 ? { ...item, suggestedProduct: rice, matchSource: 'description' as const } : item)
    const { writes } = await setup(page, { draft: (route) => route.fulfill({ json: draft({ items: suggested }) }) })
    await page.getByLabel('Choose from gallery').setInputFiles(qrImage)
    await expect(page.getByLabel('Receipt item 1 product')).toHaveValue(`p:${rice.id}`)
    await expect(line(page, 0).getByText('Product from a previous import')).toBeVisible()
    await expect(page.getByLabel('Receipt item 1 quantity')).toHaveValue('1')
    await expect(page.getByLabel('Receipt item 4 product')).toHaveValue(`p:${rice.id}`)
    await expect(line(page, 1).getByRole('checkbox', { name: 'Create new product' })).toBeChecked()
    await expect(line(page, 1).getByText('Product from a previous import')).toHaveCount(0)

    await page.getByLabel('Receipt item 1 product').selectOption(`p:${brownRice.id}`)
    await expect(line(page, 0).getByText('Product from a previous import')).toHaveCount(0)
    await page.getByLabel('Receipt store').selectOption(`s:${store.id}`)
    for (const index of [4, 3, 2]) await page.getByRole('button', { name: `Remove receipt item ${index}` }).click()
    await page.getByRole('button', { name: 'Confirm purchase' }).click()
    await expect(page.getByText('Purchase imported from the receipt.')).toBeVisible()
    expect(writes[0].items).toEqual([
      { productId: brownRice.id, quantity: '1', unitPrice: '24.90', receiptDescription: 'ARROZ TIPO 1 5KG' },
    ])
  })
})

test.describe('US4 — create store and products during the review', () => {
  test('creates them with suggestions, keeps the draft on invalid input and saves in one confirmation', async ({ page }) => {
    const { writes } = await setup(page)
    await page.getByLabel('Choose from gallery').setInputFiles(qrImage)

    await page.getByLabel('Receipt store').selectOption('__create')
    await expect(page.getByLabel('New store name')).toHaveValue('MERCADO EXEMPLO LTDA')
    await page.getByLabel('New store name').fill('Mercado Exemplo')
    await page.getByRole('button', { name: 'Create store' }).click()
    await expect(page.getByLabel('Receipt store')).toHaveValue('new')

    await unmark(page, 0, 1)
    await page.getByLabel('Receipt item 2 product').selectOption('__create')
    await expect(page.getByLabel('New product name')).toHaveValue('Banana prata kg')
    await expect(page.getByLabel('New product unit')).toHaveValue('quilograma')
    await page.getByLabel('New product name').fill('B')
    await page.getByRole('button', { name: 'Create product' }).click()
    await expect(page.getByText('Product name must contain 2 to 50 characters.')).toBeVisible()
    await expect(page.getByTestId('receipt-line')).toHaveCount(4)
    await page.getByLabel('New product name').fill('Banana prata')
    await expect(page.getByLabel('New product category').locator('option')).toHaveCount(14)
    await page.getByRole('button', { name: 'Create product' }).click()
    await expect(page.getByText('Select a product category.')).toBeVisible()
    await page.getByLabel('New product category').selectOption({ label: 'Produce' })
    await page.getByRole('button', { name: 'Create product' }).click()
    await expect(page.getByLabel('Receipt item 2 quantity')).toHaveValue('1,2345')
    await page.getByLabel('Receipt item 2 quantity').fill('1,234')

    await page.getByLabel('Receipt item 1 product').selectOption(`p:${rice.id}`)
    for (const index of [4, 3]) await page.getByRole('button', { name: `Remove receipt item ${index}` }).click()
    expect(writes).toHaveLength(0)
    await page.getByRole('button', { name: 'Confirm purchase' }).click()
    await expect(page.getByText('Purchase imported from the receipt.')).toBeVisible()
    expect(writes).toEqual([{
      date: '2026-12-12',
      newStore: { name: 'Mercado Exemplo' },
      newProducts: [{ key: 'new-1', name: 'Banana prata', category: 'produce', unit: 'quilograma' }],
      accessKey,
      items: [
        { productId: rice.id, quantity: '1', unitPrice: '24.90', receiptDescription: 'ARROZ TIPO 1 5KG' },
        { newProductKey: 'new-1', quantity: '1.234', unitPrice: '5.99', receiptDescription: 'BANANA PRATA KG' },
      ],
    }])
  })

  test('cancelling after creating locally saves nothing', async ({ page }) => {
    const { writes } = await setup(page)
    let productWrites = 0
    let storeWrites = 0
    page.on('request', (request) => {
      if (request.method() !== 'POST') return
      if (request.url().endsWith('/families/me/products')) productWrites++
      if (request.url().endsWith('/families/me/stores')) storeWrites++
    })
    await page.getByLabel('Choose from gallery').setInputFiles(qrImage)
    await page.getByLabel('Receipt store').selectOption('__create')
    await page.getByRole('button', { name: 'Create store' }).click()
    await unmark(page, 0)
    await page.getByLabel('Receipt item 1 product').selectOption('__create')
    await page.getByLabel('New product category').selectOption('pantry_staples')
    await page.getByRole('button', { name: 'Create product' }).click()
    await expect(page.getByLabel('Receipt item 1 product')).toHaveValue('n:new-1')
    await page.getByRole('button', { name: 'Cancel import' }).click()
    await expect(page.getByTestId('receipt-line')).toHaveCount(0)
    expect(writes).toHaveLength(0)
    expect(productWrites).toBe(0)
    expect(storeWrites).toBe(0)
  })
})
