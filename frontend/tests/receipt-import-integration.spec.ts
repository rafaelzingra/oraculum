import { expect, test, type Page } from '@playwright/test'
import { chooseProduct, goToShoppingTile, openShopping, itemField, openReceiptItem } from './helpers'

const accessKey = '35261212345678000195650010000001231123456784'

async function createFamily(page: Page) {
  const email = `receipt-${crypto.randomUUID()}@example.test`
  const password = 'Valid123!'
  expect((await page.request.post('/auth/register', { data: { email, password } })).ok()).toBe(true)
  expect((await page.request.post('/auth/login', { data: { email, password } })).ok()).toBe(true)
  expect((await page.request.put('/auth/me/language', { data: { language: 'en' } })).status()).toBe(204)
  expect((await page.request.post('/families', { data: { name: 'Receipt family' } })).ok()).toBe(true)
}

/**
 * A consulta à SEFAZ não é alcançável no CI: o rascunho é simulado no navegador e a confirmação usa o backend real.
 * A leitura do QR, o parser e a proteção de rede são cobertos pelos testes do backend com o stub local.
 */
test('confirms an imported purchase and ends the list cycle', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await createFamily(page)
  const product = await page.request.post('/families/me/products', { data: { name: 'Rice', category: 'pantry_staples', unit: 'unidade' } })
  expect(product.status()).toBe(201)
  const productId = (await product.json()).id as string
  expect((await page.request.post('/families/me/shopping-list/items', { data: { productId } })).status()).toBe(201)
  const shoppingBefore = await (await page.request.get('/families/me/shopping-list')).json()

  await page.route('**/families/me/receipt-imports', (route) => route.fulfill({ json: {
    accessKey, issueDate: '2026-12-12', issuerName: 'MERCADO EXEMPLO LTDA', alreadyImported: false,
    items: [
      { description: 'ARROZ TIPO 1 5KG', quantity: '2', unit: 'UN', unitPrice: '24.90', suggestedProduct: null },
      { description: 'BANANA PRATA KG', quantity: '1.234', unit: 'KG', unitPrice: '5.99', suggestedProduct: null },
    ],
  } }))

  await page.goto('/')
  await openShopping(page, 'Read receipt')
  await page.getByLabel('Take photo').setInputFiles('tests/fixtures/receipt-qr.png')
  await page.getByLabel('Receipt store').selectOption('__create')
  await page.getByLabel('New store name').fill('Mercado Exemplo')
  await page.getByRole('button', { name: 'Create store' }).click()
  // Feature 034: os itens vêm marcados para cadastro automático; aqui a associação é manual, como na 017.
  for (const index of [0, 1]) {
    await openReceiptItem(page, index + 1)
    await page.locator(`[data-line-id="${index}"]`).getByRole('checkbox', { name: 'Create new product' }).uncheck()
  }
  await chooseProduct((await itemField(page, 1, 'product')), 'Rice')
  await openReceiptItem(page, 2)
  await page.locator('[data-line-id="1"]').getByRole('button', { name: 'Create with other data' }).click()
  await page.getByLabel('New product name').fill('Banana')
  await page.getByLabel('New product category').selectOption('produce')
  await page.getByRole('button', { name: 'Create product' }).click()
  await page.getByRole('button', { name: 'Confirm purchase' }).click()
  await expect(page.getByText('Purchase imported from the receipt.')).toBeVisible()
  await goToShoppingTile(page, 'Purchase history')
  await page.locator('#purchases .purchase-summary').first().click()
  await expect(page.getByText(/2.000 unidade — R\$ 24.90/)).toBeVisible()
  await expect(page.getByText(/1.234 quilograma — R\$ 5.99/)).toBeVisible()

  const purchases = await (await page.request.get('/families/me/purchases')).json() as { store: { name: string } }[]
  expect(purchases).toHaveLength(1)
  expect(purchases[0].store.name).toBe('Mercado Exemplo')
  const names = (await (await page.request.get('/families/me/products')).json() as { name: string }[]).map((entry) => entry.name)
  expect(names.sort()).toEqual(['Banana', 'Rice'])
  expect(shoppingBefore).toHaveLength(1)
  expect(await (await page.request.get('/families/me/shopping-list')).json()).toEqual([])
})

// Feature 034: cadastro automático com backend real (T007).
test('creates one product per repeated description and reuses a similar product', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await createFamily(page)
  const milk = await page.request.post('/families/me/products', { data: { name: 'Leite Integral', category: 'dairy_eggs_deli', unit: 'unidade' } })
  expect(milk.status()).toBe(201)
  const milkId = (await milk.json()).id as string
  const store = await page.request.post('/families/me/stores', { data: { name: 'Mercado Exemplo' } })
  expect(store.status()).toBe(201)
  const storeId = (await store.json()).id as string

  await page.route('**/families/me/receipt-imports', (route) => route.fulfill({ json: {
    accessKey, issueDate: '2026-12-12', issuerName: 'MERCADO EXEMPLO LTDA', alreadyImported: false,
    items: [
      { description: 'LEITE INTEGRAL UHT 1L', quantity: '2', unit: 'UN', unitPrice: '4.99', suggestedProduct: null },
      { description: 'BANANA PRATA KG', quantity: '1.234', unit: 'KG', unitPrice: '5.99', suggestedProduct: null },
      { description: 'BANANA PRATA KG', quantity: '0.5', unit: 'KG', unitPrice: '5.99', suggestedProduct: null },
    ],
  } }))

  await page.goto('/')
  await openShopping(page, 'Read receipt')
  await page.getByLabel('Take photo').setInputFiles('tests/fixtures/receipt-qr.png')
  await page.getByLabel('Receipt store').selectOption(`s:${storeId}`)
  await openReceiptItem(page, 1)
  await page.locator('[data-line-id="0"]').getByRole('button', { name: /^Use Leite Integral/ }).click()
  await expect((await itemField(page, 1, 'product'))).toHaveValue('Leite Integral')
  await expect((await itemField(page, 2, 'category for new product'))).toHaveValue('produce')
  await openReceiptItem(page, 3)
  await expect(page.locator('[data-line-id="2"]').getByText('Same new product as item 2')).toBeVisible()
  await (await itemField(page, 2, 'name for new product')).fill('Banana prata')
  await page.getByRole('button', { name: 'Confirm purchase' }).click()
  await expect(page.getByText('Purchase imported from the receipt.')).toBeVisible()

  const products = await (await page.request.get('/families/me/products')).json() as { id: string; name: string; category: string; unit: string }[]
  expect(products.map((entry) => entry.name).sort()).toEqual(['Banana prata', 'Leite Integral'])
  const banana = products.find((entry) => entry.name === 'Banana prata')!
  expect(banana).toMatchObject({ category: 'produce', unit: 'quilograma' })
  const purchases = await (await page.request.get('/families/me/purchases')).json() as { items: { product: { id: string } }[] }[]
  expect(purchases).toHaveLength(1)
  expect(purchases[0].items.map((entry) => entry.product.id)).toEqual([milkId, banana.id, banana.id])
})

// Feature 035: unidade desconhecida e descrição não identificada confirmadas sem editar, com backend real (T008).
test('confirms unknown unit and unidentified description without editing', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await createFamily(page)
  const store = await page.request.post('/families/me/stores', { data: { name: 'Mercado Exemplo' } })
  expect(store.status()).toBe(201)
  const storeId = (await store.json()).id as string

  await page.route('**/families/me/receipt-imports', (route) => route.fulfill({ json: {
    accessKey, issueDate: '2026-12-12', issuerName: 'MERCADO EXEMPLO LTDA', alreadyImported: false,
    items: [
      { description: 'ZZQX WWVK SORTIDO', quantity: '2', unit: 'CX', unitPrice: '12.50', suggestedProduct: null },
    ],
  } }))

  await page.goto('/')
  await openShopping(page, 'Read receipt')
  await page.getByLabel('Take photo').setInputFiles('tests/fixtures/receipt-qr.png')
  await page.getByLabel('Receipt store').selectOption(`s:${storeId}`)
  await openReceiptItem(page, 1)
  await expect(page.getByText('Category not identified')).toBeVisible()
  await page.getByRole('button', { name: 'Confirm purchase' }).click()
  await expect(page.getByText('Purchase imported from the receipt.')).toBeVisible()

  const products = await (await page.request.get('/families/me/products')).json() as { category: string; unit: string }[]
  expect(products).toHaveLength(1)
  expect(products[0]).toMatchObject({ category: 'other', unit: 'unidade' })
})

// Feature 036: revisão com ligação por GTIN simulada no rascunho e nome único com backend real (T009).
// O GTIN ponta a ponta (gravar e consultar) fica no Java: ReceiptImportIntegrationTest e PurchaseIntegrationTest.
test('confirms a draft already matched by barcode without a new product and rejects a repeated name', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await createFamily(page)
  const store = await page.request.post('/families/me/stores', { data: { name: 'Mercado Exemplo' } })
  expect(store.status()).toBe(201)
  const storeId = (await store.json()).id as string
  const gtin = '07890000000017'
  let draft: unknown
  await page.route('**/families/me/receipt-imports', (route) => route.fulfill({ json: draft }))
  const importReceipt = async () => {
    await page.goto('/')
    await openShopping(page, 'Read receipt')
    await page.getByLabel('Take photo').setInputFiles('tests/fixtures/receipt-qr.png')
    await page.getByLabel('Receipt store').selectOption(`s:${storeId}`)
  }

  draft = { accessKey, issueDate: '2026-12-12', issuerName: 'MERCADO EXEMPLO LTDA', alreadyImported: false, items: [
    { description: 'ARROZ TIPO 1 5KG', quantity: '1', unit: 'UN', unitPrice: '24.90', suggestedProduct: null, gtin, matchSource: null },
  ] }
  await importReceipt()
  await (await itemField(page, 1, 'name for new product')).fill('Arroz')
  await page.getByRole('button', { name: 'Confirm purchase' }).click()
  await expect(page.getByText('Purchase imported from the receipt.')).toBeVisible()
  const first = await (await page.request.get('/families/me/products')).json() as { id: string; name: string; category: string; unit: string }[]
  expect(first.map((entry) => entry.name)).toEqual(['Arroz'])

  draft = { accessKey, issueDate: '2026-12-13', issuerName: 'OUTRO MERCADO', alreadyImported: false, items: [
    { description: 'ARROZ BRANCO TIO JOAO', quantity: '1', unit: 'UN', unitPrice: '22.90', suggestedProduct: first[0], gtin, matchSource: 'gtin' },
  ] }
  await importReceipt()
  await expect((await itemField(page, 1, 'product'))).toHaveValue(first[0].name)
  await expect(page.getByText('Matched by barcode')).toBeVisible()
  await page.getByRole('button', { name: 'Confirm purchase' }).click()
  await expect(page.getByText('Purchase imported from the receipt.')).toBeVisible()
  expect(await (await page.request.get('/families/me/products')).json()).toHaveLength(1)
  expect(await (await page.request.get('/families/me/purchases')).json()).toHaveLength(2)

  // Nome repetido na confirmação é recusado pelo backend sem gravar nada.
  const repeated = await page.request.post('/families/me/purchases', { data: {
    date: '2026-12-13', storeId, newProducts: [{ key: 'n1', name: ' ARROZ ', category: 'other', unit: 'unidade' }],
    items: [{ newProductKey: 'n1', quantity: '1', unitPrice: '1' }],
  } })
  expect(repeated.status()).toBe(400)
  expect(await repeated.json()).toMatchObject({ error: 'Já existe um produto com este nome.' })
  expect(await (await page.request.get('/families/me/purchases')).json()).toHaveLength(2)
})
