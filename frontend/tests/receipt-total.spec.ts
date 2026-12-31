import { expect, test, type Page } from '@playwright/test'
import { openReceiptItem, openShopping } from './helpers'

// Feature 089: total da nota na revisão e botão para guardar o total de uma nota já importada.
const qrImage = 'tests/fixtures/receipt-qr.png'
const accessKey = '35261212345678000195650010000001231123456784'
const store = { id: '00000000-0000-4000-8000-000000000001', name: 'Market' }
const rice = { id: '00000000-0000-4000-8000-000000000011', name: 'Rice', category: 'pantry_staples', unit: 'unidade' }
const items = [
  { description: 'ARROZ TIPO 1 5KG', quantity: '1', unit: 'UN', unitPrice: '24.90', suggestedProduct: rice, matchSource: 'description' },
  { description: 'ARROZ INTEGRAL 1KG', quantity: '2', unit: 'UN', unitPrice: '10.00', suggestedProduct: rice, matchSource: 'description' },
]

type Overrides = { receiptTotal?: string; totalSource?: 'receipt' | 'items'; alreadyImported?: boolean; completable?: boolean }

async function setup(page: Page, overrides: Overrides = {}, completion: { status: number; body: unknown } | null = null) {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (r) => r.fulfill({ json: { id: 'user', email: 'person@example.com' } }))
  await page.route('**/families/me', (r) => r.fulfill({ json: { id: 'family', name: 'Family' } }))
  await page.route('**/families/me/members', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/products', (r) => r.fulfill({ json: [rice] }))
  await page.route('**/families/me/stores', (r) => r.fulfill({ json: [store] }))
  await page.route('**/families/me/shopping-list/suggestions', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/receipt-imports', (r) => r.fulfill({ json: {
    accessKey, issueDate: '2026-12-12', issuerName: 'MERCADO EXEMPLO LTDA', alreadyImported: false, items,
    receiptTotal: '50.00', totalSource: 'receipt', completable: false, ...overrides,
  } }))
  const writes: unknown[] = []
  await page.route('**/families/me/purchases', (r) => {
    if (r.request().method() !== 'GET') writes.push(r.request().postDataJSON())
    return r.fulfill({ json: [] })
  })
  const completions: unknown[] = []
  await page.route('**/families/me/purchases/by-access-key/*/receipt-total', (r) => {
    completions.push({ url: r.request().url(), body: r.request().postDataJSON() })
    return r.fulfill({ status: completion?.status ?? 200, json: completion?.body })
  })
  await page.goto('/')
  await openShopping(page, 'Read receipt')
  await page.getByLabel('Take photo').setInputFiles(qrImage)
  await expect(page.getByTestId('receipt-line')).toHaveCount(2)
  return { writes, completions }
}

async function noHorizontalScroll(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
}

test('shows the receipt total and the live difference without changing the total', async ({ page }) => {
  await setup(page)
  const total = page.getByTestId('receipt-total')
  await expect(total).toContainText('Receipt total: R$ 50.00')
  await expect(total).toContainText('Not detailed: R$ 5.10')
  await openReceiptItem(page, 2)
  await page.getByRole('button', { name: 'Remove receipt item 2' }).click()
  await expect(total).toContainText('Receipt total: R$ 50.00')
  await expect(total).toContainText('Not detailed: R$ 25.10')
  await noHorizontalScroll(page)
})

test('labels a discount and hides the difference when the items match the total', async ({ page }) => {
  await setup(page, { receiptTotal: '40.00' })
  await expect(page.getByTestId('receipt-total')).toContainText('Receipt discount: R$ 4.90')
  await page.unroute('**/families/me/receipt-imports')
  await setup(page, { receiptTotal: '44.90' })
  await expect(page.getByTestId('receipt-total')).toContainText('Receipt total: R$ 44.90')
  await expect(page.getByTestId('receipt-total')).not.toContainText('Not detailed')
  await expect(page.getByTestId('receipt-total')).not.toContainText('discount')
})

test('labels the total as the sum of the items when the value was not read, and sends the total on confirm', async ({ page }) => {
  const { writes } = await setup(page, { receiptTotal: '44.90', totalSource: 'items' })
  await expect(page.getByTestId('receipt-total')).toContainText('Total (sum of the receipt items): R$ 44.90')
  await page.getByLabel('Receipt store').selectOption(`s:${store.id}`)
  await page.getByRole('button', { name: 'Confirm purchase' }).click()
  await expect.poll(() => writes.length).toBe(1)
  expect(writes[0]).toMatchObject({ accessKey, receiptTotal: '44.90' })
})

test('saves the total of an already imported receipt without creating a purchase', async ({ page }) => {
  const { writes, completions } = await setup(page, { alreadyImported: true, completable: true }, {
    status: 200,
    body: {
      id: '00000000-0000-4000-8000-000000000099', date: '2026-12-12', store, items: [{ product: rice, quantity: '1', unitPrice: '24.90' }],
      itemCount: 1, total: '50.00', receiptTotal: '50.00', undetailed: '25.10',
    },
  })
  await expect(page.getByText(/already imported/)).toBeVisible()
  await page.getByRole('button', { name: 'Save receipt total' }).click()
  await expect(page.getByText('Receipt total saved on the purchase.')).toBeVisible()
  expect(completions).toEqual([{ url: expect.stringContaining(`/by-access-key/${accessKey}/receipt-total`), body: { receiptTotal: '50.00' } }])
  expect(writes).toHaveLength(0)
})

test('shows an error and allows trying again when saving the total fails', async ({ page }) => {
  await setup(page, { alreadyImported: true, completable: true }, { status: 409, body: { error: 'The receipt total was already saved.', code: 'MUTATION_REJECTED' } })
  await page.getByRole('button', { name: 'Save receipt total' }).click()
  await expect(page.getByText('The receipt total was already saved.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Save receipt total' })).toBeEnabled()
})

test('offers no save button when the purchase already has the total', async ({ page }) => {
  await setup(page, { alreadyImported: true, completable: false })
  await expect(page.getByText(/already imported/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Save receipt total' })).toHaveCount(0)
})
