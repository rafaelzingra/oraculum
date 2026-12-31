import { expect, test, type Page } from '@playwright/test'
import { chooseProduct, itemField, openReceiptItem, openShopping, withSummary } from './helpers'

// Feature 088 (US2): o produto provisório escolhido na revisão adota a unidade da linha e a nota confirmada o corrige.
const accessKey = '35261212345678000195650010000001231123456784'
const store = { id: '00000000-0000-4000-8000-000000000001', name: 'Market' }
const tomato = { id: '00000000-0000-4000-8000-000000000021', name: 'Tomate', category: 'other', unit: 'unidade', provisional: true }
const edited = { id: '00000000-0000-4000-8000-000000000022', name: 'Cebola', category: 'other', unit: 'unidade', provisional: false }

type Item = { description: string; quantity: string; unit: string; unitPrice: string; suggestedProduct: null }

async function setup(page: Page, items: Item[], catalog = [tomato, edited]) {
  await page.setViewportSize({ width: 360, height: 740 })
  const completes: { id: string; body: unknown }[] = []
  await page.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (r) => r.fulfill({ json: { id: 'user', email: 'person@example.com' } }))
  await page.route('**/families/me', (r) => r.fulfill({ json: { id: 'family', name: 'Family' } }))
  await page.route('**/families/me/members', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/products', (r) => r.fulfill({ json: catalog }))
  await page.route('**/families/me/products/*/complete', (r) => {
    const id = r.request().url().split('/').at(-2)!
    completes.push({ id, body: r.request().postDataJSON() })
    return r.fulfill({ json: { ...catalog.find((product) => product.id === id), provisional: false } })
  })
  await page.route('**/families/me/stores', (r) => r.fulfill({ json: [store] }))
  await page.route('**/families/me/shopping-list/suggestions', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/receipt-imports', (r) => r.fulfill({
    json: { accessKey, issueDate: '2026-12-12', issuerName: 'MERCADO', alreadyImported: false, items },
  }))
  await page.route('**/families/me/purchases', (route) => {
    if (route.request().method() === 'GET') return route.fulfill({ json: [] })
    const body = route.request().postDataJSON() as { date: string; items: { productId: string; quantity: string; unitPrice: string }[] }
    return route.fulfill({ status: 201, json: withSummary({
      id: '00000000-0000-4000-8000-000000000099', date: body.date, store,
      items: body.items.map((item) => ({ product: catalog.find((product) => product.id === item.productId), quantity: item.quantity, unitPrice: item.unitPrice })),
    }) })
  })
  await page.goto('/')
  await openShopping(page, 'Read receipt')
  await page.getByLabel('Take photo').setInputFiles('tests/fixtures/receipt-qr.png')
  await expect(page.getByTestId('receipt-line')).toHaveCount(items.length)
  await page.getByLabel('Receipt store').selectOption(`s:${store.id}`)
  for (let index = 1; index <= items.length; index += 1) {
    await openReceiptItem(page, index)
    await page.locator(`[data-line-id="${index - 1}"]`).getByRole('checkbox', { name: 'Create new product' }).uncheck()
  }
  return completes
}

test('a provisional product in kg arrives with quantity and price and no warning, and the confirmed receipt fixes it', async ({ page }) => {
  const completes = await setup(page, [
    { description: 'TOMATE KG', quantity: '1.5', unit: 'KG', unitPrice: '5.99', suggestedProduct: null },
    { description: 'CEBOLA UN', quantity: '2', unit: 'UN', unitPrice: '4.00', suggestedProduct: null },
  ])
  await chooseProduct(await itemField(page, 1, 'product'), 'Tomate')
  await expect(await itemField(page, 1, 'quantity')).toHaveValue('1,5')
  await expect(await itemField(page, 1, 'unit price')).toHaveValue('5,99')
  await expect(page.getByText(/receipt unit \(KG\) differs/)).toHaveCount(0)
  await chooseProduct(await itemField(page, 2, 'product'), 'Cebola')
  await page.getByRole('button', { name: 'Confirm purchase' }).click()
  await expect(page.getByText('Purchase imported from the receipt.')).toBeVisible()
  // Só o provisório é corrigido; o produto já editado não é tocado.
  expect(completes).toEqual([{ id: tomato.id, body: { unit: 'quilograma', category: 'produce' } }])
})

test('two lines with different units for the same provisional product warn on the second', async ({ page }) => {
  await setup(page, [
    { description: 'TOMATE KG', quantity: '1.5', unit: 'KG', unitPrice: '5.99', suggestedProduct: null },
    { description: 'TOMATE BANDEJA', quantity: '2', unit: 'UN', unitPrice: '8.00', suggestedProduct: null },
  ])
  await chooseProduct(await itemField(page, 1, 'product'), 'Tomate')
  await chooseProduct(await itemField(page, 2, 'product'), 'Tomate')
  await expect(await itemField(page, 1, 'quantity')).toHaveValue('1,5')
  // Feature 087: unidade diferente traz quantidade 1 e o total do item.
  await expect(await itemField(page, 2, 'quantity')).toHaveValue('1')
  await expect(await itemField(page, 2, 'unit price')).toHaveValue('16,00')
  await expect(page.getByText(/receipt unit \(UN\) differs/)).toBeVisible()
  await expect(page.getByText(/receipt unit \(KG\) differs/)).toHaveCount(0)
})

test('a description the dictionary does not recognize sends only the unit', async ({ page }) => {
  const completes = await setup(page, [
    { description: 'XYZQW KG', quantity: '1.5', unit: 'KG', unitPrice: '5.99', suggestedProduct: null },
  ])
  await chooseProduct(await itemField(page, 1, 'product'), 'Tomate')
  await page.getByRole('button', { name: 'Confirm purchase' }).click()
  await expect(page.getByText('Purchase imported from the receipt.')).toBeVisible()
  expect(completes).toEqual([{ id: tomato.id, body: { unit: 'quilograma' } }])
})

test('an already edited product is never sent to complete', async ({ page }) => {
  const completes = await setup(page, [
    { description: 'CEBOLA UN', quantity: '2', unit: 'UN', unitPrice: '4.00', suggestedProduct: null },
  ])
  await chooseProduct(await itemField(page, 1, 'product'), 'Cebola')
  await page.getByRole('button', { name: 'Confirm purchase' }).click()
  await expect(page.getByText('Purchase imported from the receipt.')).toBeVisible()
  expect(completes).toEqual([])
})
