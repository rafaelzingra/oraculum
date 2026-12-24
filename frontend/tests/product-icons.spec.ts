import { expect, test, type Page } from '@playwright/test'
import { openProducts, openPantry, openProductCard, openShopping } from './helpers'

// Feature 050: sem fotos de produto; toda tela mostra só o ícone da categoria, sem botão "Photo" nem crédito.

const productId = '00000000-0000-4000-8000-000100000001'
const product = { id: productId, name: 'Rice', category: 'pantry_staples', unit: 'unidade' }

async function setup(page: Page, width = 360) {
  await page.setViewportSize({ width, height: 740 })
  await page.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (r) => r.fulfill({ json: { id: 'user', email: 'person@example.com' } }))
  await page.route('**/families/me', (r) => r.fulfill({ json: { id: 'family', name: 'Family' } }))
  await page.route('**/families/me/members', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/stores', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/purchases', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list/suggestions', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list', (r) => r.fulfill({ json: [{
    id: '00000000-0000-4000-8000-000300000001', productId, name: 'Rice', category: 'pantry_staples', unit: 'unidade',
    status: 'necessary', fixed: false,
  }] }))
  await page.route('**/families/me/products', (r) => r.fulfill({ json: [product] }))
  await page.route('**/families/me/pantry', (r) => r.fulfill({ json: [{
    productId, name: 'Rice', category: 'pantry_staples', unit: 'unidade', status: 'in_stock', adjusted: false, lastPurchaseDate: '2026-12-01',
  }] }))
  await page.goto('/')
}

async function expectNoPhotoUi(page: Page) {
  await expect(page.locator('.product-thumb--icon').first()).toBeVisible()
  await expect(page.locator('.product-thumb--icon').first()).toHaveText('🍚')
  await expect(page.locator('img.product-thumb')).toHaveCount(0)
  await expect(page.locator('.photo-credit')).toHaveCount(0)
  await expect(page.getByRole('button', { name: /^(Photo|Foto)$/ })).toHaveCount(0)
  await expect(page.getByText('Open Food Facts')).toHaveCount(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
}

test('catalog grid shows the category icon and no Photo button or credit', async ({ page }) => {
  await setup(page)
  await openProducts(page)
  await expectNoPhotoUi(page)
  await openProductCard(page, 'Rice, Pantry Staples, unidade')
  await expect(page.getByRole('button', { name: /^Edit Rice/ })).toBeVisible()
  await expectNoPhotoUi(page)
})

test('pantry grid shows the category icon and no photo credit', async ({ page }) => {
  await setup(page)
  await openPantry(page)
  await expectNoPhotoUi(page)
})

test('shopping list shows only names, with no icon and no photo credit', async ({ page }) => {
  await setup(page)
  await openShopping(page, 'Shopping list')
  await expect(page.locator('#shopping-list .shopping-row').first()).toBeVisible()
  await expect(page.locator('#shopping-list .product-thumb')).toHaveCount(0)
  await expect(page.getByRole('img', { name: /photo/i })).toHaveCount(0)
})

// A revisão do cupom mostra o ícone da categoria do produto ligado, sem foto e sem crédito, em en e em pt.
for (const language of ['en', 'pt'] as const) {
  test(`receipt review shows the category icon and no photo or credit (${language})`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 })
    await page.addInitScript((lang) => window.localStorage.setItem('oraculum.language', lang), language)
    await page.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
    await page.route('**/auth/me', (r) => r.fulfill({ json: { id: 'user', email: 'person@example.com', language } }))
    await page.route('**/families/me', (r) => r.fulfill({ json: { id: 'family', name: 'Family' } }))
    await page.route('**/families/me/members', (r) => r.fulfill({ json: [] }))
    await page.route('**/families/me/stores', (r) => r.fulfill({ json: [] }))
    await page.route('**/families/me/products', (r) => r.fulfill({ json: [product] }))
    await page.route('**/families/me/shopping-list', (r) => r.fulfill({ json: [] }))
    await page.route('**/families/me/purchases', (r) => r.fulfill({ json: [] }))
    await page.route('**/families/me/receipt-imports', (r) => r.fulfill({ json: {
      accessKey: '35261212345678000195650010000001231123456784', issueDate: '2026-12-12', issuerName: 'MERCADO',
      alreadyImported: false,
      items: [{ description: 'ARROZ TIPO 1 5KG', quantity: '1', unit: 'UN', unitPrice: '4.99', suggestedProduct: product,
        gtin: null, matchSource: 'description' }],
    } }))
    await page.goto('/#shopping-list/receipt')
    await page.locator('input[type=file]').nth(1).setInputFiles('tests/fixtures/receipt-qr.png')
    await expect(page.getByTestId('receipt-line').first()).toBeVisible()
    await expect(page.getByTestId('receipt-line').first().locator('.product-thumb--icon')).toHaveText('🍚')
    await expectNoPhotoUi(page)
  })
}
