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
