import { expect, test, type Page, type Route } from '@playwright/test'
import { openShopping, withSummary } from './helpers'

// Feature 034: cadastro automático de produtos na revisão do cupom, com mocks e viewport de celular.

const qrImage = 'tests/fixtures/receipt-qr.png'
const accessKey = '35261212345678000195650010000001231123456784'
const store = { id: '00000000-0000-4000-8000-000000000001', name: 'Market' }

type Product = { id: string; name: string; category: string; unit: string }
type Item = { description: string; quantity: string; unit: string; unitPrice: string; suggestedProduct: Product | null }
type Body = {
  date: string
  storeId?: string
  newProducts?: { key: string; name: string; category: string; unit: string }[]
  accessKey?: string
  items: { productId?: string; newProductKey?: string; quantity: string; unitPrice: string; receiptDescription?: string }[]
}

function item(description: string, unit = 'UN', quantity = '1', unitPrice = '4.99'): Item {
  return { description, quantity, unit, unitPrice, suggestedProduct: null }
}

/** Responde como o backend: a compra com os produtos existentes e os criados. */
function created(body: Body, products: Product[]) {
  const newProducts = new Map((body.newProducts ?? []).map((product, index) => [product.key, {
    id: `00000000-0000-4000-8000-0000000001${String(index).padStart(2, '0')}`,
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

async function setup(page: Page, items: Item[], options: { products?: Product[]; purchase?: (route: Route) => Promise<void> } = {}) {
  const products = options.products ?? []
  await page.setViewportSize({ width: 360, height: 740 })
  await page.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (r) => r.fulfill({ json: { id: 'user', email: 'person@example.com' } }))
  await page.route('**/families/me', (r) => r.fulfill({ json: { id: 'family', name: 'Family' } }))
  await page.route('**/families/me/members', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/products', (r) => r.fulfill({ json: products }))
  await page.route('**/families/me/stores', (r) => r.fulfill({ json: [store] }))
  await page.route('**/families/me/shopping-list/suggestions', (route) => route.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/receipt-imports', (route) => route.fulfill({ json: {
    accessKey, issueDate: '2026-12-12', issuerName: 'MERCADO EXEMPLO LTDA', alreadyImported: false, items,
  } }))
  const writes: Body[] = []
  await page.route('**/families/me/purchases', (route) => {
    if (route.request().method() === 'GET') return route.fulfill({ json: [] })
    const body = route.request().postDataJSON() as Body
    writes.push(body)
    if (options.purchase) return options.purchase(route)
    return route.fulfill({ status: 201, json: created(body, products) })
  })
  await page.goto('/')
  await openShopping(page)
  await page.getByLabel('Take photo').setInputFiles(qrImage)
  await expect(page.getByTestId('receipt-line')).toHaveCount(items.length)
  await page.getByLabel('Receipt store').selectOption(`s:${store.id}`)
  return { writes }
}

function line(page: Page, index: number) {
  return page.getByTestId('receipt-line').nth(index)
}

async function expectNoHorizontalScroll(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
}

const dictionaryReceipt = [
  item('LEITE UHT INTEGRAL 1L'),
  item('DETERGENTE LIQUIDO 500ML', 'UN', '2', '2.49'),
  item('BANANA PRATA KG', 'KG', '1.234', '5.99'),
  item('LEITE UHT INTEGRAL 1L'),
]

test.describe('US1 — new items come ready to be registered', () => {
  test('SC-001: a receipt fully covered by the dictionary is confirmed with a single tap', async ({ page }) => {
    const { writes } = await setup(page, dictionaryReceipt)
    for (const index of [0, 1, 2]) await expect(line(page, index).getByRole('checkbox', { name: 'Create new product' })).toBeChecked()
    await expect(page.getByLabel('Receipt item 1 name for new product')).toHaveValue('Leite uht integral 1L')
    await expect(page.getByLabel('Receipt item 1 category for new product')).toHaveValue('dairy_eggs_deli')
    await expect(line(page, 0).getByText('Suggested category')).toBeVisible()
    await expect(page.getByLabel('Receipt item 1 unit for new product')).toHaveValue('unidade')
    await expect(page.getByLabel('Receipt item 3 unit for new product')).toHaveValue('quilograma')
    await expect(page.getByLabel('Receipt item 3 quantity')).toHaveValue('1,234')
    await expect(line(page, 3).getByText('Same new product as item 1')).toBeVisible()
    await expect(line(page, 3).getByRole('checkbox', { name: 'Create new product' })).toHaveCount(0)
    await expect(page.getByText('3 new products will be created.')).toBeVisible()
    await expectNoHorizontalScroll(page)

    await page.getByRole('button', { name: 'Confirm purchase' }).click()
    await expect(page.getByText('Purchase imported from the receipt.')).toBeVisible()
    expect(writes).toEqual([{
      date: '2026-12-12',
      storeId: store.id,
      newProducts: [
        { key: 'auto-1', name: 'Leite uht integral 1L', category: 'dairy_eggs_deli', unit: 'unidade' },
        { key: 'auto-2', name: 'Detergente liquido 500ML', category: 'cleaning', unit: 'unidade' },
        { key: 'auto-3', name: 'Banana prata kg', category: 'produce', unit: 'quilograma' },
      ],
      accessKey,
      items: [
        { newProductKey: 'auto-1', quantity: '1', unitPrice: '4.99', receiptDescription: 'LEITE UHT INTEGRAL 1L' },
        { newProductKey: 'auto-2', quantity: '2', unitPrice: '2.49', receiptDescription: 'DETERGENTE LIQUIDO 500ML' },
        { newProductKey: 'auto-3', quantity: '1.234', unitPrice: '5.99', receiptDescription: 'BANANA PRATA KG' },
        { newProductKey: 'auto-1', quantity: '1', unitPrice: '4.99', receiptDescription: 'LEITE UHT INTEGRAL 1L' },
      ],
    }])
  })

  test('empty category and unit block the confirmation until chosen, and edits are sent', async ({ page }) => {
    const long = 'PRODUTO DIVERSO SORTIDO EMBALAGEM ECONOMICA FAMILIA GRANDE PROMO'
    const { writes } = await setup(page, [item(long, 'PCT', '2', '7.50')])
    await expect(page.getByLabel('Receipt item 1 name for new product')).toHaveValue('Produto diverso sortido embalagem economica')
    await expect(page.getByLabel('Receipt item 1 category for new product')).toHaveValue('other')
    await expect(line(page, 0).getByText('Suggested category')).toHaveCount(0)
    await expect(page.getByLabel('Receipt item 1 unit for new product')).toHaveValue('unidade')
    await expect(page.getByLabel('Receipt item 1 quantity')).toHaveValue('2')

    await page.getByLabel('Receipt item 1 name for new product').fill('P')
    await page.getByLabel('Receipt item 1 category for new product').selectOption('')
    await page.getByLabel('Receipt item 1 unit for new product').selectOption('')
    await page.getByRole('button', { name: 'Confirm purchase' }).click()
    await expect(page.getByText('Review the highlighted fields before confirming.')).toBeVisible()
    await expect(page.getByLabel('Receipt item 1 name for new product')).toHaveAttribute('aria-invalid', 'true')
    await expect(page.getByLabel('Receipt item 1 category for new product')).toHaveAttribute('aria-invalid', 'true')
    await expect(page.getByLabel('Receipt item 1 unit for new product')).toHaveAttribute('aria-invalid', 'true')
    expect(writes).toHaveLength(0)

    await page.getByLabel('Receipt item 1 name for new product').fill('Kit sortido')
    await page.getByLabel('Receipt item 1 category for new product').selectOption({ label: 'Other' })
    await page.getByLabel('Receipt item 1 unit for new product').selectOption('litro')
    await expect(line(page, 0).getByText(/receipt unit \(PCT\) differs/)).toBeVisible()
    await page.getByLabel('Receipt item 1 quantity').fill('2')
    await page.getByLabel('Receipt item 1 unit price').fill('7,50')
    await page.getByRole('button', { name: 'Confirm purchase' }).click()
    await expect(page.getByText('Purchase imported from the receipt.')).toBeVisible()
    expect(writes[0].newProducts).toEqual([{ key: 'auto-1', name: 'Kit sortido', category: 'other', unit: 'litro' }])
    expect(writes[0].items).toEqual([{ newProductKey: 'auto-1', quantity: '2', unitPrice: '7.50', receiptDescription: long }])
  })

  test('cancelling saves nothing', async ({ page }) => {
    const { writes } = await setup(page, dictionaryReceipt)
    await page.getByRole('button', { name: 'Cancel import' }).click()
    await expect(page.getByTestId('receipt-line')).toHaveCount(0)
    expect(writes).toHaveLength(0)
  })

  test('an unknown outcome is not shown as created and is not resent', async ({ page }) => {
    const { writes } = await setup(page, dictionaryReceipt, { purchase: (route) => route.abort('failed') })
    await page.getByRole('button', { name: 'Confirm purchase' }).click()
    await expect(page.getByText('Another submission may create an additional purchase; the previous outcome remains unknown.')).toBeVisible()
    await expect(page.getByText('Purchase imported from the receipt.')).toHaveCount(0)
    await expect(page.getByTestId('receipt-line')).toHaveCount(4)
    expect(writes).toHaveLength(1)
  })
})

const milk = { id: '00000000-0000-4000-8000-000000000021', name: 'Leite Integral', category: 'pantry_staples', unit: 'unidade' }
const milkUht = { id: '00000000-0000-4000-8000-000000000022', name: 'Leite integral UHT', category: 'other', unit: 'unidade' }
const plainMilk = { id: '00000000-0000-4000-8000-000000000023', name: 'Leite', category: 'dairy_eggs_deli', unit: 'unidade' }
const coconutMilk = { id: '00000000-0000-4000-8000-000000000024', name: 'Leite de coco', category: 'pantry_staples', unit: 'unidade' }
const rice = { id: '00000000-0000-4000-8000-000000000025', name: 'Arroz 1KG', category: 'pantry_staples', unit: 'unidade' }

test.describe('US2 — use a similar product instead of creating one', () => {
  test('shows up to 3 similar products in order and uses the chosen one', async ({ page }) => {
    const { writes } = await setup(page, [item('LEITE INTEGRAL UHT 1L'), item('FEIJAO CARIOCA 1KG', 'UN', '1', '8.99')], {
      products: [coconutMilk, plainMilk, milk, milkUht, rice],
    })
    const similar = line(page, 0).locator('.receipt-similar button')
    await expect(similar).toHaveText([
      'Use Leite integral UHT — Other — unidade',
      'Use Leite Integral — Pantry Staples — unidade',
      'Use Leite — Dairy, Eggs & Deli — unidade',
    ])
    // Categoria do primeiro parecido existente que não é Other, antes do dicionário.
    await expect(page.getByLabel('Receipt item 1 category for new product')).toHaveValue('pantry_staples')
    await expect(line(page, 0).getByText('Suggested category')).toBeVisible()
    // Só "1KG" coincide com "Arroz 1KG": palavras com número não tornam produtos parecidos.
    await expect(line(page, 1).getByText('Similar products')).toHaveCount(0)
    await expect(page.getByLabel('Receipt item 2 category for new product')).toHaveValue('pantry_staples')
    await expectNoHorizontalScroll(page)

    await line(page, 0).getByRole('button', { name: 'Use Leite Integral — Pantry Staples — unidade' }).click()
    await expect(line(page, 0).getByRole('checkbox', { name: 'Create new product' })).not.toBeChecked()
    await expect(page.getByLabel('Receipt item 1 product')).toHaveValue(`p:${milk.id}`)
    await expect(page.getByLabel('Receipt item 1 quantity')).toHaveValue('1')
    await expect(page.getByLabel('Receipt item 1 unit price')).toHaveValue('4,99')
    await expect(page.getByText('1 new product will be created.')).toBeVisible()

    await page.getByRole('button', { name: 'Confirm purchase' }).click()
    await expect(page.getByText('Purchase imported from the receipt.')).toBeVisible()
    expect(writes[0].newProducts).toEqual([{ key: 'auto-2', name: 'Feijao carioca 1KG', category: 'pantry_staples', unit: 'unidade' }])
    expect(writes[0].items).toEqual([
      { productId: milk.id, quantity: '1', unitPrice: '4.99', receiptDescription: 'LEITE INTEGRAL UHT 1L' },
      { newProductKey: 'auto-2', quantity: '1', unitPrice: '8.99', receiptDescription: 'FEIJAO CARIOCA 1KG' },
    ])
  })

  test('a new product of another line can be used, creating a single product', async ({ page }) => {
    const { writes } = await setup(page, [item('LEITE INT 1L'), item('LEITE INTEGRAL 1L')])
    await line(page, 0).getByRole('button', { name: 'Use Leite integral 1L — Dairy, Eggs & Deli — unidade (new)' }).click()
    await expect(page.getByLabel('Receipt item 1 product')).toHaveValue('n:auto-2')
    await expect(page.getByText('1 new product will be created.')).toBeVisible()

    await page.getByRole('button', { name: 'Confirm purchase' }).click()
    await expect(page.getByText('Purchase imported from the receipt.')).toBeVisible()
    expect(writes[0].newProducts).toEqual([{ key: 'auto-2', name: 'Leite integral 1L', category: 'dairy_eggs_deli', unit: 'unidade' }])
    expect(writes[0].items).toEqual([
      { newProductKey: 'auto-2', quantity: '1', unitPrice: '4.99', receiptDescription: 'LEITE INT 1L' },
      { newProductKey: 'auto-2', quantity: '1', unitPrice: '4.99', receiptDescription: 'LEITE INTEGRAL 1L' },
    ])
  })
})

const whiteRice = { id: '00000000-0000-4000-8000-000000000031', name: 'Arroz branco', category: 'pantry_staples', unit: 'unidade' }

function checkbox(page: Page, index: number) {
  return line(page, index).getByRole('checkbox', { name: 'Create new product' })
}

test.describe('US3 — unmark and associate manually', () => {
  test('an unmarked line is associated like in 017, and an empty one blocks the confirmation', async ({ page }) => {
    const { writes } = await setup(page, [item('LEITE INTEGRAL 1L')], { products: [whiteRice] })
    await checkbox(page, 0).uncheck()
    await expect(page.getByLabel('Receipt item 1 product')).toHaveValue('')
    await expect(page.getByLabel('Receipt item 1 name for new product')).toHaveCount(0)
    await expect(page.getByText(/will be created/)).toHaveCount(0)
    await page.getByRole('button', { name: 'Confirm purchase' }).click()
    await expect(page.getByText('Review the highlighted fields before confirming.')).toBeVisible()
    await expect(page.getByLabel('Receipt item 1 product')).toHaveAttribute('aria-invalid', 'true')
    expect(writes).toHaveLength(0)

    await page.getByLabel('Receipt item 1 product').selectOption(`p:${whiteRice.id}`)
    await page.getByRole('button', { name: 'Confirm purchase' }).click()
    await expect(page.getByText('Purchase imported from the receipt.')).toBeVisible()
    expect(writes[0].newProducts).toBeUndefined()
    expect(writes[0].items).toEqual([
      { productId: whiteRice.id, quantity: '1', unitPrice: '4.99', receiptDescription: 'LEITE INTEGRAL 1L' },
    ])
  })

  test('marking again brings back the suggested values', async ({ page }) => {
    await setup(page, [item('LEITE INTEGRAL 1L')])
    await page.getByLabel('Receipt item 1 name for new product').fill('Something else')
    await page.getByLabel('Receipt item 1 category for new product').selectOption({ label: 'Other' })
    await checkbox(page, 0).uncheck()
    await checkbox(page, 0).check()
    await expect(page.getByLabel('Receipt item 1 name for new product')).toHaveValue('Leite integral 1L')
    await expect(page.getByLabel('Receipt item 1 category for new product')).toHaveValue('dairy_eggs_deli')
    await expect(page.getByLabel('Receipt item 1 quantity')).toHaveValue('1')
  })

  test('unmarking a group clears the other lines that used its new product', async ({ page }) => {
    await setup(page, [item('LEITE INT 1L'), item('LEITE INTEGRAL 1L')])
    await line(page, 0).getByRole('button', { name: /^Use Leite integral 1L/ }).click()
    await expect(page.getByLabel('Receipt item 1 product')).toHaveValue('n:auto-2')
    await checkbox(page, 1).uncheck()
    await expect(page.getByLabel('Receipt item 1 product')).toHaveValue('')
    await expect(page.getByLabel('Receipt item 2 product')).toHaveValue('')
    await expect(page.getByLabel('Receipt item 1 product').locator('option', { hasText: '(new)' })).toHaveCount(0)
  })

  test('removing the only line of a group takes its new product out of the submission', async ({ page }) => {
    const { writes } = await setup(page, [item('LEITE INT 1L'), item('LEITE INTEGRAL 1L'), item('DETERGENTE 500ML')])
    await line(page, 0).getByRole('button', { name: /^Use Leite integral 1L/ }).click()
    await expect(page.getByText('2 new products will be created.')).toBeVisible()
    await page.getByRole('button', { name: 'Remove receipt item 2' }).click()
    await expect(page.getByLabel('Receipt item 1 product')).toHaveValue('')
    await expect(page.getByText('1 new product will be created.')).toBeVisible()
    await checkbox(page, 0).check()
    await page.getByRole('button', { name: 'Confirm purchase' }).click()
    await expect(page.getByText('Purchase imported from the receipt.')).toBeVisible()
    expect(writes[0].newProducts?.map((product) => product.name)).toEqual(['Leite int 1L', 'Detergente 500ML'])
    expect(writes[0].items.map((entry) => entry.receiptDescription)).toEqual(['LEITE INT 1L', 'DETERGENTE 500ML'])
    await expectNoHorizontalScroll(page)
  })
})
