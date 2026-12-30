import { expect, test, type Page } from '@playwright/test'
import { openShopping, withSummary } from './helpers'

// Feature 086: o mercado já usado para o emitente da nota vem preenchido na revisão.

const accessKey = '35261212345678000195650010000001231123456784'
const market = { id: '00000000-0000-4000-8000-000000000001', name: 'Market' }
const other = { id: '00000000-0000-4000-8000-000000000002', name: 'Other market' }
const rice = { id: '00000000-0000-4000-8000-000000000011', name: 'Rice', category: 'pantry_staples', unit: 'unidade' }

type Body = { storeId?: string; newStore?: { name: string } }

async function open(page: Page, suggestedStore: unknown) {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (r) => r.fulfill({ json: { id: 'user', email: 'person@example.com' } }))
  await page.route('**/families/me', (r) => r.fulfill({ json: { id: 'family', name: 'Family' } }))
  await page.route('**/families/me/members', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/products', (r) => r.fulfill({ json: [rice] }))
  await page.route('**/families/me/stores', (r) => r.fulfill({ json: [market, other] }))
  await page.route('**/families/me/shopping-list/suggestions', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list', (r) => r.fulfill({ json: [] }))
  const writes: Body[] = []
  await page.route('**/families/me/purchases', (route) => {
    if (route.request().method() === 'GET') return route.fulfill({ json: [] })
    writes.push(route.request().postDataJSON() as Body)
    return route.fulfill({ status: 201, json: withSummary({
      id: '00000000-0000-4000-8000-000000000099', date: '2026-12-12', store: storeFor(route.request().postDataJSON() as Body),
      items: [{ product: rice, quantity: '1', unitPrice: '24.90' }],
    }) })
  })
  await page.route('**/families/me/receipt-imports', (r) => r.fulfill({ json: {
    accessKey, issueDate: '2026-12-12', issuerName: 'MERCADO EXEMPLO LTDA', alreadyImported: false, suggestedStore,
    items: [{ description: 'ARROZ TIPO 1 5KG', quantity: '1', unit: 'UN', unitPrice: '24.90', suggestedProduct: rice, matchSource: 'description' }],
  } }))
  await page.goto('/')
  await openShopping(page, 'Read receipt')
  await page.getByLabel('Take photo').setInputFiles('tests/fixtures/receipt-qr.png')
  await expect(page.getByLabel('Receipt store')).toBeVisible()
  return { writes }
}

const storeFor = (body: Body) => body.newStore ? { id: '00000000-0000-4000-8000-000000000098', name: body.newStore.name } : body.storeId === other.id ? other : market
const select = (page: Page) => page.getByLabel('Receipt store')
const form = (page: Page) => page.getByLabel('New store name')

test('a known market comes selected, without the create form, and can be changed', async ({ page }) => {
  const { writes } = await open(page, market)
  await expect(select(page)).toHaveValue(`s:${market.id}`)
  await expect(form(page)).toHaveCount(0)
  await select(page).selectOption(`s:${other.id}`)
  await expect(select(page)).toHaveValue(`s:${other.id}`)
  await page.getByRole('button', { name: 'Confirm purchase' }).click()
  await expect(page.getByText('Purchase imported from the receipt.')).toBeVisible()
  expect(writes).toHaveLength(1)
  expect(writes[0].storeId).toBe(other.id)
  expect(writes[0].newStore).toBeUndefined()
})

test('confirming with the suggested market sends only its id', async ({ page }) => {
  const { writes } = await open(page, market)
  await page.getByRole('button', { name: 'Confirm purchase' }).click()
  await expect(page.getByText('Purchase imported from the receipt.')).toBeVisible()
  expect(writes[0].storeId).toBe(market.id)
  expect(writes[0].newStore).toBeUndefined()
})

test('a suggested market missing from the family list opens the create form', async ({ page }) => {
  await open(page, { id: '00000000-0000-4000-8000-0000000000ff', name: 'Gone' })
  await expect(select(page)).toHaveValue('')
  await expect(form(page)).toHaveValue('MERCADO EXEMPLO LTDA')
})

test('without suggestion the create form opens with the receipt name, and creating sends newStore', async ({ page }) => {
  const { writes } = await open(page, null)
  await expect(select(page)).toHaveValue('')
  await expect(form(page)).toHaveValue('MERCADO EXEMPLO LTDA')
  await page.getByRole('button', { name: 'Create store' }).click()
  await page.getByRole('button', { name: 'Confirm purchase' }).click()
  await expect(page.getByText('Purchase imported from the receipt.')).toBeVisible()
  expect(writes[0].newStore).toEqual({ name: 'MERCADO EXEMPLO LTDA' })
  expect(writes[0].storeId).toBeUndefined()
})

test('cancelling the create form returns to the empty selector', async ({ page }) => {
  await open(page, null)
  await page.getByRole('button', { name: 'Cancel' }).first().click()
  await expect(form(page)).toHaveCount(0)
  await expect(select(page)).toHaveValue('')
})
