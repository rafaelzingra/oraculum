import { expect, test, type Page } from '@playwright/test'
import { openPantry, openProductCard, openShopping } from './helpers'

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
  await expect(page.getByRole('button', { name: /^Photo/ })).toHaveCount(0)
  await expect(page.getByText('Open Food Facts')).toHaveCount(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
}

test('catalog grid shows the category icon and no Photo button or credit', async ({ page }) => {
  await setup(page)
  await openShopping(page, 'Products')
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

test('shopping list shows the category icon and no photo credit', async ({ page }) => {
  await setup(page)
  await openShopping(page, 'Shopping list')
  await expectNoPhotoUi(page)
})
