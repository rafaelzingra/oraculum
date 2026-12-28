import { expect, test, type Page } from '@playwright/test'
import { chooseProduct, goToShoppingTile, openShopping, itemField, openReceiptItem } from './helpers'

// Feature 020 com backend real (T007). Os screenshots vão para a pasta do teste em test-results.
const accessKey = '35261212345678000195650010000001231123456784'

async function createFamily(page: Page) {
  const email = `purchase-management-${crypto.randomUUID()}@example.test`
  const password = 'Valid123!'
  expect((await page.request.post('/auth/register', { data: { email, password } })).ok()).toBe(true)
  expect((await page.request.post('/auth/login', { data: { email, password } })).ok()).toBe(true)
  expect((await page.request.put('/auth/me/language', { data: { language: 'en' } })).status()).toBe(204)
  expect((await page.request.post('/families', { data: { name: 'Purchase family' } })).ok()).toBe(true)
}

async function created(page: Page, path: string, data: object): Promise<string> {
  const response = await page.request.post(path, { data })
  expect(response.status()).toBe(201)
  return (await response.json()).id as string
}

test('registers, edits with the total corrected and deletes a purchase', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await createFamily(page)
  const milk = await created(page, '/families/me/products', { name: 'Milk', category: 'dairy_eggs_deli', unit: 'litro' })
  const rice = await created(page, '/families/me/products', { name: 'Rice', category: 'pantry_staples', unit: 'quilograma' })
  const market = await created(page, '/families/me/stores', { name: 'Market' })
  const corner = await created(page, '/families/me/stores', { name: 'Corner Shop' })
  const shoppingBefore = await (await page.request.get('/families/me/shopping-list')).json()
  const pantryBefore = await (await page.request.get('/families/me/pantry')).json()

  await page.goto('/')
  await openShopping(page, 'Manual purchase')
  await page.getByLabel('Purchase date').fill('2026-12-01')
  await page.getByLabel('Purchase store').selectOption(corner)
  await chooseProduct(page.getByLabel('Purchase product 1'), 'Milk')
  await page.getByLabel('Quantity 1').fill('2')
  await page.getByLabel('Unit price 1').fill('3,40')
  await page.getByRole('button', { name: 'Add item', exact: true }).click()
  await chooseProduct(page.getByLabel('Purchase product 2'), 'Rice')
  await page.getByLabel('Quantity 2').fill('0,333')
  await page.getByLabel('Unit price 2').fill('1,01')
  await page.getByRole('button', { name: 'Register purchase' }).click()
  await expect(page.getByText('Purchase registered.')).toBeVisible()
  await goToShoppingTile(page, 'Purchase history')

  const list = page.locator('#purchases')
  const summary = list.locator('.purchase-summary').first()
  await expect(summary).toContainText('R$ 7.14')
  // Sem ID na tela (Feature 039): a compra é identificada por data, mercado e total.
  const card = list.locator('li.purchase-item').first()
  await summary.click()
  await card.scrollIntoViewIfNeeded()
  await card.screenshot({ path: testInfo.outputPath('01-list-mobile.png') })

  await card.getByRole('button', { name: 'Edit purchase 12/01/2026 — Corner Shop — R$ 7.14' }).click()
  await card.getByLabel('Edit unit price 1', { exact: true }).fill('3,10')
  await card.getByRole('combobox', { name: 'Edit purchase store', exact: true }).selectOption(market)
  // Altura maior só para o print: o formulário aberto passa da tela e a barra superior fixa o cobriria.
  await page.setViewportSize({ width: 360, height: 1400 })
  await card.screenshot({ path: testInfo.outputPath('02-edit-mobile.png') })
  await page.setViewportSize({ width: 360, height: 800 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  await card.getByRole('button', { name: 'Save purchase changes' }).click()
  await expect(card.getByText('Purchase updated.')).toBeVisible()
  await expect(summary).toContainText('Market')
  await expect(summary).toContainText('R$ 6.54')
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Shopping', level: 1 })).toBeVisible()
  await expect(list.locator('.purchase-summary').first()).toContainText('R$ 6.54')
  await list.locator('.purchase-summary').first().click()
  await expect(list.getByRole('button', { name: 'Delete purchase 12/01/2026 — Market — R$ 6.54' })).toBeVisible()

  await page.setViewportSize({ width: 1280, height: 900 })
  await card.scrollIntoViewIfNeeded()
  await list.screenshot({ path: testInfo.outputPath('04-list-desktop.png') })
  await page.setViewportSize({ width: 360, height: 800 })

  await card.getByRole('button', { name: 'Delete purchase 12/01/2026 — Market — R$ 6.54' }).click()
  await expect(card.getByText('Delete this purchase?')).toBeVisible()
  await card.screenshot({ path: testInfo.outputPath('03-delete-mobile.png') })
  await card.getByRole('button', { name: 'Confirm delete purchase 12/01/2026 — Market — R$ 6.54' }).click()
  await expect(list.getByText('Purchase deleted.')).toBeVisible()
  await expect(list.getByText('No purchases yet.')).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Shopping', level: 1 })).toBeVisible()
  await expect(list.getByText('No purchases yet.')).toBeVisible()
  expect((await (await page.request.get('/families/me/products')).json() as unknown[]).length).toBe(2)
  expect((await (await page.request.get('/families/me/stores')).json() as unknown[]).length).toBe(2)
  expect(await (await page.request.get('/families/me/shopping-list')).json()).toEqual(shoppingBefore)
  expect(await (await page.request.get('/families/me/pantry')).json()).toEqual(pantryBefore)
})

/**
 * A consulta à SEFAZ não é alcançável no CI: o rascunho é simulado no navegador e a confirmação usa o backend real,
 * como na 017. O "já importado" do rascunho é coberto pelo teste de integração do backend.
 */
test('an imported purchase can be edited, deleted and imported again', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await createFamily(page)
  const rice = await created(page, '/families/me/products', { name: 'Rice', category: 'pantry_staples', unit: 'unidade' })
  const store = await created(page, '/families/me/stores', { name: 'Mercado Exemplo' })
  await page.route('**/families/me/receipt-imports', (route) => route.fulfill({ json: {
    accessKey, issueDate: '2026-12-12', issuerName: 'MERCADO EXEMPLO LTDA', alreadyImported: false,
    items: [{ description: 'ARROZ TIPO 1 5KG', quantity: '2', unit: 'UN', unitPrice: '24.90', suggestedProduct: null }],
  } }))

  async function importReceipt() {
    await page.getByLabel('Take photo').setInputFiles('tests/fixtures/receipt-qr.png')
    await page.getByLabel('Receipt store').selectOption(`s:${store}`)
    await openReceiptItem(page, 1)
    await page.getByTestId('receipt-line').first().getByRole('checkbox', { name: 'Create new product' }).uncheck()
    await chooseProduct((await itemField(page, 1, 'product')), 'Rice')
    await page.getByRole('button', { name: 'Confirm purchase' }).click()
    await expect(page.getByText('Purchase imported from the receipt.')).toBeVisible()
  }

  await page.goto('/')
  await openShopping(page, 'Read receipt')
  await importReceipt()
  await goToShoppingTile(page, 'Purchase history')
  const list = page.locator('#purchases')
  await expect(list.locator('.purchase-summary').first()).toContainText('R$ 49.80')
  const id = ((await (await page.request.get('/families/me/purchases')).json()) as { id: string }[])[0].id
  const card = list.locator('li.purchase-item').first()
  await list.locator('.purchase-summary').first().click()

  await card.getByRole('button', { name: 'Edit purchase 12/12/2026 — Mercado Exemplo — R$ 49.80' }).click()
  await card.getByLabel('Edit quantity 1', { exact: true }).fill('1')
  await card.getByRole('button', { name: 'Save purchase changes' }).click()
  await expect(card.getByText('Purchase updated.')).toBeVisible()
  await expect(list.locator('.purchase-summary').first()).toContainText('R$ 24.90')

  await card.getByRole('button', { name: 'Delete purchase 12/12/2026 — Mercado Exemplo — R$ 24.90' }).click()
  await card.getByRole('button', { name: 'Confirm delete purchase 12/12/2026 — Mercado Exemplo — R$ 24.90' }).click()
  await expect(list.getByText('No purchases yet.')).toBeVisible()

  await goToShoppingTile(page, 'Read receipt')
  await importReceipt()
  const purchases = await (await page.request.get('/families/me/purchases')).json() as { id: string; total: string }[]
  expect(purchases).toHaveLength(1)
  expect(purchases[0].id).not.toBe(id)
  expect(purchases[0].total).toBe('49.80')
})
