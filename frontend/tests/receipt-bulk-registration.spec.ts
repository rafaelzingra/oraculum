import { expect, test, type Page } from '@playwright/test'
import { openShopping, withSummary } from './helpers'

// Feature 035: cadastro em lote do cupom, com mocks e viewport de celular.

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

function created(body: Body, products: Product[]) {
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

async function setup(page: Page, items: Item[], products: Product[] = []) {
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
    return route.fulfill({ status: 201, json: created(body, products) })
  })
  await page.goto('/')
  await openShopping(page)
  await page.getByLabel('Take photo').setInputFiles(qrImage)
  await expect(page.getByTestId('receipt-line')).toHaveCount(items.length)
  await page.getByLabel('Receipt store').selectOption(`s:${store.id}`)
  return { writes }
}

test.describe('US1 — every new item comes with unit and category', () => {
  test('unknown codes fall back to unidade and unidentified descriptions to Other', async ({ page }) => {
    const { writes } = await setup(page, [
      item('PAO FORMA PCT', 'PCT', '2', '7.5'),
      item('COCA COLA CX', 'CX', '1', '30'),
      item('LEITE UHT INTEGRAL 1L', 'LT', '3', '4.99'),
      item('ZZQX WWVK', 'XYZ', '1', '9.9'),
    ])
    await expect(page.getByLabel('Receipt item 1 unit for new product')).toHaveValue('unidade')
    await expect(page.getByLabel('Receipt item 1 quantity')).toHaveValue('2')
    await expect(page.getByLabel('Receipt item 1 unit price')).toHaveValue('7,5')
    await expect(page.getByLabel('Receipt item 2 unit for new product')).toHaveValue('unidade')
    await expect(page.getByLabel('Receipt item 3 unit for new product')).toHaveValue('litro')
    await expect(page.getByLabel('Receipt item 3 quantity')).toHaveValue('3')
    await expect(page.getByLabel('Receipt item 4 unit for new product')).toHaveValue('unidade')
    await expect(page.getByLabel('Receipt item 4 quantity')).toHaveValue('1')
    await expect(page.getByLabel('Receipt item 4 category for new product')).toHaveValue('other')
    await expect(page.getByTestId('receipt-line').nth(3).getByText('Category not identified')).toBeVisible()
    await expect(page.getByTestId('receipt-line').nth(3).getByText('Suggested category')).toHaveCount(0)
    await expect(page.getByTestId('receipt-line').nth(2).getByText('Suggested category')).toBeVisible()
    await expect(page.getByTestId('receipt-line').nth(2).getByText('Category not identified')).toHaveCount(0)

    await page.getByRole('button', { name: 'Confirm purchase' }).click()
    await expect(page.getByText('Purchase imported from the receipt.')).toBeVisible()
    expect(writes[0].newProducts?.map((product) => product.unit)).toEqual(['unidade', 'unidade', 'litro', 'unidade'])
    expect(writes[0].newProducts![3]).toMatchObject({ category: 'other', unit: 'unidade' })
  })

  test('SC-001: a receipt with 200 items is confirmed without touching any item', async ({ page }) => {
    const items = Array.from({ length: 200 }, (_, index) => item(`ZZQ PRODUTO ${index} ${'ABCDEFGHIJ'[index % 10]}${index}`, 'CX', '1', '2.5'))
    const { writes } = await setup(page, items)
    await page.getByRole('button', { name: 'Confirm purchase' }).click()
    await expect(page.getByText('Purchase imported from the receipt.')).toBeVisible()
    expect(writes).toHaveLength(1)
    expect(writes[0].items).toHaveLength(200)
    expect(writes[0].newProducts).toHaveLength(200)
    for (const product of writes[0].newProducts!) {
      expect(product.unit).toBe('unidade')
      expect(product.category).not.toBe('')
    }
  })
})

function line(page: Page, index: number) {
  return page.getByTestId('receipt-line').nth(index)
}

async function expectNoHorizontalScroll(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
}

const mixedReceipt = [
  item('ZZA UNO', 'UN', '1', '3'),
  item('ZZB DOIS', 'KG', '1.5', '4'),
  item('ZZC TRES', 'UN', '2', '5'),
  item('ZZA UNO', 'UN', '3', '3'),
  item('LEITE UHT INTEGRAL 1L', 'UN', '1', '4.99'),
]

test.describe('US2 — bulk correction', () => {
  test('applies a category to the selected items only', async ({ page }) => {
    const { writes } = await setup(page, mixedReceipt)
    const apply = page.getByRole('button', { name: /^Apply to \d+ selected items$/ })
    await expect(apply).toBeDisabled()
    await expect(page.getByText('0 selected', { exact: true })).toBeVisible()
    await page.getByLabel('Select item 1').check()
    await page.getByLabel('Select item 3').check()
    await expect(page.getByText('2 selected', { exact: true })).toBeVisible()
    await expect(apply).toBeDisabled()
    await page.getByLabel('Bulk category').selectOption('pantry_staples')
    await expect(page.getByRole('button', { name: 'Apply to 2 selected items' })).toBeEnabled()
    await page.getByRole('button', { name: 'Apply to 2 selected items' }).click()

    await expect(page.getByLabel('Receipt item 1 category for new product')).toHaveValue('pantry_staples')
    await expect(page.getByLabel('Receipt item 3 category for new product')).toHaveValue('pantry_staples')
    await expect(page.getByLabel('Receipt item 2 category for new product')).toHaveValue('other')
    await expect(page.getByLabel('Receipt item 5 category for new product')).toHaveValue('dairy_eggs_deli')
    await expect(page.getByLabel('Bulk category')).toHaveValue('')
    await expect(page.getByText('0 selected', { exact: true })).toBeVisible()
    await expect(page.getByLabel('Select item 1')).not.toBeChecked()
    await expectNoHorizontalScroll(page)

    await page.getByRole('button', { name: 'Confirm purchase' }).click()
    await expect(page.getByText('Purchase imported from the receipt.')).toBeVisible()
    expect(writes[0].newProducts?.map((product) => product.category)).toEqual([
      'pantry_staples', 'other', 'pantry_staples', 'dairy_eggs_deli',
    ])
  })

  test('a repeated description is one product and is applied once', async ({ page }) => {
    const { writes } = await setup(page, mixedReceipt)
    await expect(page.getByLabel(/^Select item \d+$/)).toHaveCount(4)
    await expect(line(page, 3).getByText('Same new product as item 1')).toBeVisible()
    await page.getByLabel('Select item 1').check()
    await expect(page.getByText('1 selected', { exact: true })).toBeVisible()
    await page.getByLabel('Bulk unit').selectOption('litro')
    await page.getByRole('button', { name: 'Apply to 1 selected items' }).click()
    await expect(page.getByText('2 lines need quantity and price.')).toBeVisible()
    await expect(page.getByLabel('Receipt item 1 unit for new product')).toHaveValue('litro')
    await expect(page.getByLabel('Receipt item 4 quantity')).toHaveValue('')
    await expect(page.getByLabel('Receipt item 4 unit price')).toHaveValue('')

    // Validação da 017: campos vazios destacados e nada enviado.
    await page.getByRole('button', { name: 'Confirm purchase' }).click()
    await expect(page.getByText('Review the highlighted fields before confirming.')).toBeVisible()
    await expect(page.getByLabel('Receipt item 1 quantity')).toHaveAttribute('aria-invalid', 'true')
    await expect(page.getByLabel('Receipt item 4 unit price')).toHaveAttribute('aria-invalid', 'true')
    expect(writes).toHaveLength(0)

    await page.getByLabel('Receipt item 1 quantity').fill('1')
    await page.getByLabel('Receipt item 1 unit price').fill('3')
    await page.getByLabel('Receipt item 4 quantity').fill('3')
    await page.getByLabel('Receipt item 4 unit price').fill('3')
    await page.getByRole('button', { name: 'Confirm purchase' }).click()
    await expect(page.getByText('Purchase imported from the receipt.')).toBeVisible()
    expect(writes[0].newProducts?.[0]).toMatchObject({ unit: 'litro' })
  })

  test('applies a unit and keeps the values of lines whose unit still matches', async ({ page }) => {
    await setup(page, mixedReceipt)
    await page.getByLabel('Select item 2').check()
    await page.getByLabel('Bulk unit').selectOption('quilograma')
    await page.getByRole('button', { name: 'Apply to 1 selected items' }).click()
    await expect(page.getByText(/need quantity and price|needs quantity and price/)).toHaveCount(0)
    await expect(page.getByLabel('Receipt item 2 quantity')).toHaveValue('1,5')
  })

  test('select all shown and clear selection', async ({ page }) => {
    await setup(page, mixedReceipt)
    await page.getByRole('button', { name: 'Select all shown' }).click()
    await expect(page.getByText('4 selected', { exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Apply to 4 selected items' })).toBeDisabled()
    await page.getByRole('button', { name: 'Clear selection' }).click()
    await expect(page.getByText('0 selected', { exact: true })).toBeVisible()
  })

  test('removing the only line of a product drops it from the selection', async ({ page }) => {
    await setup(page, mixedReceipt)
    await page.getByLabel('Select item 2').check()
    await page.getByLabel('Select item 3').check()
    await expect(page.getByText('2 selected', { exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Remove receipt item 2' }).click()
    await expect(page.getByText('1 selected', { exact: true })).toBeVisible()
  })

  test('manual flow: an unknown code with an existing unidade product copies quantity and price without a warning', async ({ page }) => {
    const rice = { id: '00000000-0000-4000-8000-000000000011', name: 'Rice', category: 'pantry_staples', unit: 'unidade' }
    await setup(page, [item('ZZQ CAIXA', 'CX', '2', '9.5')], [rice])
    await page.getByRole('checkbox', { name: 'Create new product' }).uncheck()
    await page.getByLabel('Receipt item 1 product').selectOption(`p:${rice.id}`)
    await expect(page.getByLabel('Receipt item 1 quantity')).toHaveValue('2')
    await expect(page.getByLabel('Receipt item 1 unit price')).toHaveValue('9,5')
    await expect(page.getByText(/differs from the product unit/)).toHaveCount(0)
  })
})

test.describe('US3 — filter items in Other', () => {
  test('shows only Other, hides corrected items and keeps hidden ones in the purchase', async ({ page }) => {
    const { writes } = await setup(page, mixedReceipt)
    await expect(page.getByText(/^Showing /)).toHaveCount(0)
    await page.getByLabel('Select item 1').check()
    await page.getByLabel('Show only items in Other').check()
    await expect(page.getByText('Showing 4 of 5 items')).toBeVisible()
    await expect(page.getByTestId('receipt-line')).toHaveCount(4)
    await expect(page.getByText('0 selected', { exact: true })).toBeVisible()

    await page.getByLabel('Select item 1').check()
    await page.getByLabel('Bulk category').selectOption('beverages')
    await page.getByRole('button', { name: 'Apply to 1 selected items' }).click()
    await expect(page.getByText('Showing 2 of 5 items')).toBeVisible()
    await expect(page.getByTestId('receipt-line')).toHaveCount(2)
    await expectNoHorizontalScroll(page)

    await page.getByRole('button', { name: 'Select all shown' }).click()
    await expect(page.getByText('2 selected', { exact: true })).toBeVisible()
    await page.getByLabel('Bulk category').selectOption('cleaning')
    await page.getByRole('button', { name: 'Apply to 2 selected items' }).click()
    await expect(page.getByText('No items in Other.')).toBeVisible()
    await expect(page.getByTestId('receipt-line')).toHaveCount(0)

    await page.getByRole('button', { name: 'Confirm purchase' }).click()
    await expect(page.getByText('Purchase imported from the receipt.')).toBeVisible()
    expect(writes[0].items).toHaveLength(5)
    expect(writes[0].newProducts?.map((product) => product.category)).toEqual([
      'beverages', 'cleaning', 'cleaning', 'dairy_eggs_deli',
    ])
  })

  test('a failed confirmation turns the filter off to show the highlighted fields', async ({ page }) => {
    const { writes } = await setup(page, mixedReceipt)
    // Item 5 (leite) não está em "Other": o filtro o esconde.
    await page.getByLabel('Receipt item 5 quantity').fill('')
    await page.getByLabel('Select item 1').check()
    await page.getByLabel('Show only items in Other').check()
    await expect(page.getByTestId('receipt-line')).toHaveCount(4)
    await expect(page.getByLabel('Receipt item 5 quantity')).toHaveCount(0)

    await page.getByRole('button', { name: 'Confirm purchase' }).click()
    await expect(page.getByText('Review the highlighted fields before confirming.')).toBeVisible()
    expect(writes).toHaveLength(0)
    await expect(page.getByLabel('Show only items in Other')).not.toBeChecked()
    await expect(page.getByText(/^Showing /)).toHaveCount(0)
    await expect(page.getByTestId('receipt-line')).toHaveCount(5)
    await expect(page.getByText('0 selected', { exact: true })).toBeVisible()
    await expect(page.getByLabel('Receipt item 5 quantity')).toHaveAttribute('aria-invalid', 'true')
  })

  test('turning the filter off shows every item again', async ({ page }) => {
    await setup(page, mixedReceipt)
    await page.getByLabel('Show only items in Other').check()
    await page.getByLabel('Show only items in Other').uncheck()
    await expect(page.getByTestId('receipt-line')).toHaveCount(5)
  })
})

test.describe('Mobile', () => {
  test('the bulk bar has no horizontal scroll and 44 px targets at 360 px', async ({ page }) => {
    await setup(page, mixedReceipt)
    await page.locator('.receipt-bulk').scrollIntoViewIfNeeded()
    await expectNoHorizontalScroll(page)
    // Caixas de seleção: a área de toque é o rótulo inteiro.
    const touchTargets = [
      page.getByRole('button', { name: 'Select all shown' }), page.getByRole('button', { name: 'Clear selection' }),
      page.getByRole('button', { name: /^Apply to/ }), page.getByLabel('Bulk category'), page.getByLabel('Bulk unit'),
      page.locator('label', { has: page.getByLabel('Show only items in Other') }),
      page.locator('label', { has: page.getByLabel('Select item 1') }),
    ]
    for (const control of touchTargets) {
      const box = await control.boundingBox()
      expect(box, 'control is rendered').not.toBeNull()
      expect(box!.height).toBeGreaterThanOrEqual(44)
      expect(box!.width).toBeGreaterThanOrEqual(44)
    }
  })
})
