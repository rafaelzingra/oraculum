import { expect, test, type Page } from '@playwright/test'
import { openShopping, withSummary, itemField, openReceiptItem } from './helpers'

// Feature 087: nome genérico do servidor na revisão do cupom, com mocks e viewport de celular.

const qrImage = 'tests/fixtures/receipt-qr.png'
const accessKey = '35261212345678000195650010000001231123456784'
const store = { id: '00000000-0000-4000-8000-000000000001', name: 'Market' }
const chicken = { id: '00000000-0000-4000-8000-000000000015', name: 'Frango', category: 'meat_seafood', unit: 'quilograma' }

type Item = {
  description: string; quantity: string; unit: string; unitPrice: string
  suggestedProduct: null; gtin: null; matchSource: null; aiSuggestion: null
  genericName: string | null; genericCategory: 'meat_seafood' | null
}
type Body = {
  date: string
  newProducts?: { key: string; name: string; category: string; unit: string }[]
  items: { productId?: string; newProductKey?: string; quantity: string; unitPrice: string }[]
}

function item(description: string, quantity: string, unit: string, unitPrice: string,
  genericName: string | null, genericCategory: 'meat_seafood' | null = null): Item {
  return { description, quantity, unit, unitPrice, suggestedProduct: null, gtin: null, matchSource: null, aiSuggestion: null,
    genericName, genericCategory }
}

const cuts = [
  item('PEITO FRANGO KG', '1.2', 'KG', '14.90', 'Frango', 'meat_seafood'),
  item('ASA DE FRANGO KG', '0.8', 'KG', '12.50', 'Frango', 'meat_seafood'),
  item('COXA E SOBRECOXA KG', '2', 'KG', '9.99', 'Frango', 'meat_seafood'),
]

async function setup(page: Page, items: Item[], products: typeof chicken[] = []) {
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
    const newProducts = new Map((body.newProducts ?? []).map((product, index) => [product.key, {
      id: `00000000-0000-4000-8000-0000000001${String(index).padStart(2, '0')}`,
      name: product.name, category: product.category, unit: product.unit,
    }]))
    return route.fulfill({ status: 201, json: withSummary({
      id: '00000000-0000-4000-8000-000000000099', date: body.date, store,
      items: body.items.map((entry) => ({
        product: entry.productId ? products.find((product) => product.id === entry.productId) : newProducts.get(entry.newProductKey!),
        quantity: entry.quantity, unitPrice: entry.unitPrice,
      })),
    }) })
  })
  await page.goto('/')
  await openShopping(page, 'Read receipt')
  await page.getByLabel('Choose from gallery').setInputFiles(qrImage)
  await expect(page.getByTestId('receipt-line').first()).toBeVisible()
  return { writes }
}

async function expectNoHorizontalScroll(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
}

test.describe('generic product names in the receipt review', () => {
  test('chicken cuts become a single Frango product with their own quantities and prices', async ({ page }) => {
    const { writes } = await setup(page, cuts)
    await expect(page.getByText('3 items · 3 ready · 1 new product', { exact: false })).toBeVisible()
    await expect(await itemField(page, 1, 'name for new product')).toHaveValue('Frango')
    await expect(await itemField(page, 1, 'category for new product')).toHaveValue('meat_seafood')
    await expect(page.getByText('Suggested by AI')).toHaveCount(0)
    for (const index of [2, 3]) {
      await openReceiptItem(page, index)
      await expect(await itemField(page, index, 'product')).toHaveValue('Frango')
    }
    await expect(await itemField(page, 2, 'quantity')).toHaveValue('0,8')
    await expect(await itemField(page, 2, 'unit price')).toHaveValue('12,50')
    await expect(await itemField(page, 3, 'quantity')).toHaveValue('2')
    await expectNoHorizontalScroll(page)

    await page.getByLabel('Receipt store').selectOption(`s:${store.id}`)
    await page.getByRole('button', { name: 'Confirm purchase' }).click()
    await expect(page.getByText('Purchase imported from the receipt.')).toBeVisible()
    expect(writes[0].newProducts).toHaveLength(1)
    expect(writes[0].newProducts?.[0]).toMatchObject({ name: 'Frango', category: 'meat_seafood', unit: 'quilograma' })
    expect(writes[0].items.map((entry) => [entry.quantity, entry.unitPrice])).toEqual([
      ['1.2', '14.90'], ['0.8', '12.50'], ['2', '9.99'],
    ])
  })

  test('an existing Frango product links the cuts', async ({ page }) => {
    const { writes } = await setup(page, cuts, [chicken])
    await expect(page.getByText('3 items · 3 ready · 0 new products', { exact: false })).toBeVisible()
    for (const index of [1, 2, 3]) {
      await openReceiptItem(page, index)
      await expect(await itemField(page, index, 'product')).toHaveValue('Frango')
    }
    await page.getByLabel('Receipt store').selectOption(`s:${store.id}`)
    await page.getByRole('button', { name: 'Confirm purchase' }).click()
    await expect(page.getByText('Purchase imported from the receipt.')).toBeVisible()
    expect(writes[0].newProducts ?? []).toHaveLength(0)
    expect(writes[0].items.every((entry) => entry.productId === chicken.id)).toBe(true)
  })

  test('a unit that differs from the product comes filled with quantity 1 and the item total, and confirms', async ({ page }) => {
    const { writes } = await setup(page, [item('FRANGO INTEIRO BANDEJA', '2', 'UN', '13.45', 'Frango', 'meat_seafood')], [chicken])
    await openReceiptItem(page, 1)
    await expect(await itemField(page, 1, 'product')).toHaveValue('Frango')
    await expect(await itemField(page, 1, 'quantity')).toHaveValue('1')
    await expect(await itemField(page, 1, 'unit price')).toHaveValue('26,90')
    await expect(page.getByText(/Quantity 1 and the item total were filled in/)).toBeVisible()
    await expectNoHorizontalScroll(page)
    await page.getByLabel('Receipt store').selectOption(`s:${store.id}`)
    await page.getByRole('button', { name: 'Confirm purchase' }).click()
    await expect(page.getByText('Purchase imported from the receipt.')).toBeVisible()
    expect(writes[0].items).toMatchObject([{ productId: chicken.id, quantity: '1', unitPrice: '26.90' }])
  })

  test('the generic name is editable, a pack loses its packaging and the layout does not scroll sideways', async ({ page }) => {
    const { writes } = await setup(page, [
      item('PACK REFRIGERANTE 12X350ML', '1', 'UN', '38.90', 'Refrigerante'),
      item('PEITO FRANGO KG', '1', 'KG', '15.00', 'Frango', 'meat_seafood'),
    ])
    await expect(await itemField(page, 1, 'name for new product')).toHaveValue('Refrigerante')
    await expect(await itemField(page, 2, 'name for new product')).toHaveValue('Frango')
    await (await itemField(page, 2, 'name for new product')).fill('Frango fresco')
    await expectNoHorizontalScroll(page)
    await page.getByLabel('Receipt store').selectOption(`s:${store.id}`)
    await page.getByRole('button', { name: 'Confirm purchase' }).click()
    await expect(page.getByText('Purchase imported from the receipt.')).toBeVisible()
    expect(writes[0].newProducts?.map((product) => product.name)).toEqual(['Refrigerante', 'Frango fresco'])
  })

  test('without a generic name the receipt based name is kept', async ({ page }) => {
    await setup(page, [item('LEITE UHT INTEGRAL 1L', '1', 'UN', '4.99', null)])
    await expect(await itemField(page, 1, 'name for new product')).toHaveValue('Leite uht integral 1L')
  })
})
