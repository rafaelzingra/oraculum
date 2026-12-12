import { expect, test, type Page } from '@playwright/test'
import { openShopping } from './helpers'

const accessKey = '35261212345678000195650010000001231123456784'

async function createFamily(page: Page) {
  const email = `receipt-${crypto.randomUUID()}@example.test`
  const password = 'Valid123!'
  expect((await page.request.post('/auth/register', { data: { email, password } })).ok()).toBe(true)
  expect((await page.request.post('/auth/login', { data: { email, password } })).ok()).toBe(true)
  expect((await page.request.post('/families', { data: { name: 'Receipt family' } })).ok()).toBe(true)
}

/**
 * A consulta à SEFAZ não é alcançável no CI: o rascunho é simulado no navegador e a confirmação usa o backend real.
 * A leitura do QR, o parser e a proteção de rede são cobertos pelos testes do backend com o stub local.
 */
test('confirms an imported purchase, suggests the product next time and leaves shopping list and pantry unchanged', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await createFamily(page)
  const product = await page.request.post('/families/me/products', { data: { name: 'Rice', category: 'Food', unit: 'unidade' } })
  expect(product.status()).toBe(201)
  const productId = (await product.json()).id as string
  expect((await page.request.post('/families/me/shopping-list/items', { data: { productId } })).status()).toBe(201)
  expect((await page.request.post('/families/me/pantry/entries', { data: { productId, quantity: '3' } })).ok()).toBe(true)
  const shoppingBefore = await (await page.request.get('/families/me/shopping-list')).json()
  const pantryBefore = await (await page.request.get('/families/me/pantry')).json()

  let suggestion: unknown = null
  let alreadyImported = false
  await page.route('**/families/me/receipt-imports', (route) => route.fulfill({ json: {
    accessKey, issueDate: '2026-12-12', issuerName: 'MERCADO EXEMPLO LTDA', alreadyImported,
    items: [
      { description: 'ARROZ TIPO 1 5KG', quantity: '2', unit: 'UN', unitPrice: '24.90', suggestedProduct: suggestion },
      { description: 'BANANA PRATA KG', quantity: '1.234', unit: 'KG', unitPrice: '5.99', suggestedProduct: null },
    ],
  } }))

  await page.goto('/')
  await page.getByRole('button', { name: 'Navigation menu' }).click()
  await openShopping(page)
  await page.getByLabel('Take photo').setInputFiles('tests/fixtures/receipt-qr.png')
  await page.getByLabel('Receipt store').selectOption('__create')
  await page.getByLabel('New store name').fill('Mercado Exemplo')
  await page.getByRole('button', { name: 'Create store' }).click()
  await page.getByLabel('Receipt item 1 product').selectOption(`p:${productId}`)
  await page.getByLabel('Receipt item 2 product').selectOption('__create')
  await page.getByLabel('New product name').fill('Banana')
  await page.getByLabel('New product category').fill('Fruit')
  await page.getByRole('button', { name: 'Create product' }).click()
  await page.getByRole('button', { name: 'Confirm purchase' }).click()
  await expect(page.getByText('Purchase imported from the receipt.')).toBeVisible()
  await expect(page.getByText(/2,000 unidade — R\$ 24,90/)).toBeVisible()
  await expect(page.getByText(/1,234 quilograma — R\$ 5,99/)).toBeVisible()

  const purchases = await (await page.request.get('/families/me/purchases')).json() as { store: { name: string } }[]
  expect(purchases).toHaveLength(1)
  expect(purchases[0].store.name).toBe('Mercado Exemplo')
  const names = (await (await page.request.get('/families/me/products')).json() as { name: string }[]).map((entry) => entry.name)
  expect(names.sort()).toEqual(['Banana', 'Rice'])
  expect(await (await page.request.get('/families/me/shopping-list')).json()).toEqual(shoppingBefore)
  expect(await (await page.request.get('/families/me/pantry')).json()).toEqual(pantryBefore)

  // Uma descrição inválida para o backend rejeita tudo: nada é salvo.
  const rejected = await page.request.post('/families/me/purchases', { data: {
    date: '2026-12-12', newStore: { name: 'Other store' }, accessKey,
    items: [{ productId, quantity: '1', unitPrice: '1.00', receiptDescription: 'X'.repeat(121) }],
  } })
  expect(rejected.status()).toBe(400)
  expect(await (await page.request.get('/families/me/purchases')).json()).toHaveLength(1)
  expect(await (await page.request.get('/families/me/stores')).json()).toHaveLength(1)

  // O backend real devolve a sugestão e o aviso de cupom já importado na próxima consulta; aqui o rascunho
  // simulado reproduz esse retorno para verificar que a revisão o apresenta.
  suggestion = { id: productId, name: 'Rice', category: 'Food', unit: 'unidade' }
  alreadyImported = true
  await page.getByLabel('Choose from gallery').setInputFiles('tests/fixtures/receipt-qr.png')
  await expect(page.getByText('This receipt was already imported. Confirming will create another purchase.')).toBeVisible()
  await expect(page.getByLabel('Receipt item 1 product')).toHaveValue(`p:${productId}`)
})
