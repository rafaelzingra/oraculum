import { expect, test, type Page } from '@playwright/test'
import { chooseProduct, openShopping, withSummary, itemField, openReceiptItem } from './helpers'

// Feature 037: nome genérico e categoria da IA na revisão do cupom, com mocks e viewport de celular.

const qrImage = 'tests/fixtures/receipt-qr.png'
const accessKey = '35261212345678000195650010000001231123456784'
const store = { id: '00000000-0000-4000-8000-000000000001', name: 'Market' }
const rice = { id: '00000000-0000-4000-8000-000000000011', name: 'Rice', category: 'pantry_staples', unit: 'unidade' }
const fruit = { id: '00000000-0000-4000-8000-000000000012', name: 'Fruit', category: 'produce', unit: 'unidade' }
const products = [rice, fruit]

type Ai = { name: string; category: string | null }
type Item = {
  description: string; quantity: string; unit: string; unitPrice: string
  suggestedProduct: typeof rice | null; gtin: string | null; matchSource: 'ai' | null; aiSuggestion: Ai | null
}
type Body = {
  date: string
  newProducts?: { key: string; name: string; category: string; unit: string }[]
  items: { productId?: string; newProductKey?: string; quantity: string; unitPrice: string }[]
}

function item(description: string, aiSuggestion: Ai | null = null, suggestedProduct: typeof rice | null = null): Item {
  return {
    description, quantity: '1', unit: 'UN', unitPrice: '4.99', suggestedProduct, gtin: null,
    matchSource: suggestedProduct ? 'ai' : null, aiSuggestion,
  }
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

async function line(page: Page, index: number) {
  await openReceiptItem(page, index + 1)
  return page.locator(`[data-line-id="${index}"]`)
}

async function expectNoHorizontalScroll(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
}

test.describe('AI name and category in the review', () => {
  test('uses the AI name and category for a new product and drops the badge when the name is edited', async ({ page }) => {
    const { writes } = await setup(page, [
      item('BANANA PRATA KG', { name: 'Banana', category: 'produce' }),
      item('CAFE TORRADO 500G', { name: 'Café', category: null }),
    ])
    await expect((await itemField(page, 1, 'name for new product'))).toHaveValue('Banana')
    await expect((await itemField(page, 1, 'category for new product'))).toHaveValue('produce')
    await expect((await line(page, 0)).getByText('Suggested by AI')).toBeVisible()
    await expect((await itemField(page, 2, 'name for new product'))).toHaveValue('Café')
    await expect((await line(page, 1)).getByText('Suggested by AI')).toBeVisible()
    await expectNoHorizontalScroll(page)

    await (await itemField(page, 1, 'name for new product')).fill('Banana nanica')
    await expect((await line(page, 0)).getByText('Suggested by AI')).toHaveCount(0)
    await expect((await line(page, 1)).getByText('Suggested by AI')).toBeVisible()

    await page.getByLabel('Receipt store').selectOption(`s:${store.id}`)
    for (const index of [1, 2]) {
      await (await itemField(page, index, 'quantity')).fill('1')
      await (await itemField(page, index, 'unit price')).fill('4,99')
    }
    await (await itemField(page, 2, 'category for new product')).selectOption('pantry_staples')
    await page.getByRole('button', { name: 'Confirm purchase' }).click()
    await expect(page.getByText('Purchase imported from the receipt.')).toBeVisible()
    expect(writes[0].newProducts?.map((product) => product.name)).toEqual(['Banana nanica', 'Café'])
  })

  test('shows the badge on an item linked to an existing product and drops it when the product is swapped', async ({ page }) => {
    await setup(page, [item('BANANA PRATA KG', null, fruit)])
    await expect((await itemField(page, 1, 'product'))).toHaveValue('Fruit')
    await expect((await line(page, 0)).getByText('Suggested by AI')).toBeVisible()
    await expectNoHorizontalScroll(page)
    await chooseProduct((await itemField(page, 1, 'product')), 'Rice')
    await expect((await line(page, 0)).getByText('Suggested by AI')).toHaveCount(0)
  })

  test('two groups with the same AI name create a single new product', async ({ page }) => {
    const { writes } = await setup(page, [
      item('BANANA PRATA KG', { name: 'Banana', category: 'produce' }),
      item('BANANA NANICA KG', { name: 'banana', category: 'produce' }),
    ])
    await expect((await itemField(page, 1, 'name for new product'))).toHaveValue('Banana')
    await expect((await itemField(page, 2, 'name for new product'))).toHaveCount(0)
    await expect((await itemField(page, 2, 'product'))).toHaveValue('Banana')
    await page.getByLabel('Receipt store').selectOption(`s:${store.id}`)
    for (const index of [1, 2]) {
      await (await itemField(page, index, 'quantity')).fill('1')
      await (await itemField(page, index, 'unit price')).fill('4,99')
    }
    await page.getByRole('button', { name: 'Confirm purchase' }).click()
    await expect(page.getByText('Purchase imported from the receipt.')).toBeVisible()
    expect(writes[0].newProducts).toHaveLength(1)
  })

  test('a draft without suggestions keeps the receipt based name and no AI badge', async ({ page }) => {
    await setup(page, [item('LEITE UHT INTEGRAL 1L')])
    await expect((await itemField(page, 1, 'name for new product'))).toHaveValue('Leite uht integral 1L')
    await expect(page.getByText('Suggested by AI')).toHaveCount(0)
    await expectNoHorizontalScroll(page)
  })
})
