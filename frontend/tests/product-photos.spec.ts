import { expect, test, type Page } from '@playwright/test'
import { openPantry, openProductCard, openShopping } from './helpers'

// Feature 041: miniaturas, crédito do Open Food Facts, laço de sincronização e diálogo "Photo", com mocks e celular.

const qrImage = 'tests/fixtures/receipt-qr.png'
const accessKey = '35261212345678000195650010000001231123456784'
const photo = '/families/me/products/00000000-0000-4000-8000-000000000011/photo/image?v=1'
const rice = { id: '00000000-0000-4000-8000-000000000011', name: 'Rice', category: 'pantry_staples', unit: 'unidade',
  photoUrl: photo, photoPending: false, photographer: 'Ann', photographerUrl: 'https://world.openfoodfacts.org/product/ann-1/' }
const milk = { id: '00000000-0000-4000-8000-000000000012', name: 'Milk', category: 'dairy_eggs_deli', unit: 'litro',
  photoUrl: null, photoPending: false }
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64')

const noHorizontalScroll = (target: Page) => target.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)

async function base(page: Page) {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (r) => r.fulfill({ json: { id: 'user', email: 'person@example.com' } }))
  await page.route('**/families/me', (r) => r.fulfill({ json: { id: 'family', name: 'Family' } }))
  await page.route('**/families/me/members', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/stores', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/purchases', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list/suggestions', (r) => r.fulfill({ json: [] }))
  await page.route(/\/photo\/image|images\.openfoodfacts\.org/, (r) => r.fulfill({ contentType: 'image/png', body: png }))
}

test.describe('thumbnails and credit', () => {
  test('catalog shows the photo, the category icon without photo, and the credit', async ({ page }) => {
    await base(page)
    await page.route('**/families/me/products', (r) => r.fulfill({ json: [rice, milk] }))
    await page.route('**/families/me/shopping-list', (r) => r.fulfill({ json: [] }))
    await page.goto('/')
    await openShopping(page, 'Products')
    const item = (name: string) => page.locator('#products').getByRole('listitem').filter({ hasText: name })
    await expect(item('Rice').locator('img.product-thumb')).toHaveAttribute('src', photo)
    await expect(item('Rice').locator('img.product-thumb')).toHaveAttribute('referrerpolicy', 'no-referrer')
    await expect(item('Milk').locator('img')).toHaveCount(0)
    await expect(item('Milk').locator('.product-thumb--icon')).toHaveText('🧀')
    await expect(page.getByRole('link', { name: 'Open Food Facts' })).toHaveAttribute('href', 'https://world.openfoodfacts.org')
    await expect(page.getByText('Photos:')).toBeVisible()
    expect(await noHorizontalScroll(page)).toBe(true)
  })

  test('an image that fails to load falls back to the category icon', async ({ page }) => {
    await base(page)
    await page.route(/\/photo\/image|images\.openfoodfacts\.org/, (r) => r.abort())
    await page.route('**/families/me/products', (r) => r.fulfill({ json: [rice] }))
    await page.route('**/families/me/shopping-list', (r) => r.fulfill({ json: [] }))
    await page.goto('/')
    await openShopping(page, 'Products')
    await expect(page.locator('#products .product-thumb--icon')).toHaveText('🍚')
    await expect(page.locator('#products img.product-thumb')).toHaveCount(0)
  })

  test('shopping list and pantry show thumbnails and no credit without photos', async ({ page }) => {
    await base(page)
    await page.route('**/families/me/products', (r) => r.fulfill({ json: [rice, milk] }))
    await page.route('**/families/me/shopping-list', (r) => r.fulfill({ json: [
      { id: '00000000-0000-4000-8000-000000000021', productId: rice.id, name: 'Rice', category: rice.category,
        unit: 'unidade', status: 'necessary', fixed: false, photoUrl: photo, photoPending: false },
      { id: '00000000-0000-4000-8000-000000000022', productId: milk.id, name: 'Milk', category: milk.category,
        unit: 'litro', status: 'necessary', fixed: false, photoUrl: null, photoPending: false },
    ] }))
    await page.route('**/families/me/pantry', (r) => r.fulfill({ json: [
      { productId: milk.id, name: 'Milk', category: milk.category, unit: 'litro', status: 'in_stock', adjusted: false,
        lastPurchaseDate: '2026-12-01', photoUrl: null, photoPending: false },
    ] }))
    await page.goto('/')
    await openShopping(page, 'Shopping list')
    await expect(page.locator('#shopping-list img.product-thumb')).toHaveAttribute('src', photo)
    await expect(page.locator('#shopping-list .product-thumb--icon')).toHaveText('🧀')
    await expect(page.getByText('Photos:')).toBeVisible()
    expect(await noHorizontalScroll(page)).toBe(true)
    await openPantry(page)
    await expect(page.locator('.product-grid .product-thumb--icon')).toHaveText('🧀')
    await expect(page.getByText('Photos:')).toHaveCount(0)
    expect(await noHorizontalScroll(page)).toBe(true)
  })

  test('receipt review shows the chosen product photo', async ({ page }) => {
    await base(page)
    await page.route('**/families/me/products', (r) => r.fulfill({ json: [rice, milk] }))
    await page.route('**/families/me/shopping-list', (r) => r.fulfill({ json: [] }))
    await page.route('**/families/me/receipt-imports', (r) => r.fulfill({ json: {
      accessKey, issueDate: '2026-12-12', issuerName: 'MERCADO', alreadyImported: false, items: [{
        description: 'ARROZ TIPO 1', quantity: '1', unit: 'UN', unitPrice: '4.99', gtin: null, matchSource: 'similarity',
        aiSuggestion: null, suggestedProduct: rice }],
    } }))
    await page.goto('/')
    await openShopping(page, 'Read receipt')
    await page.getByLabel('Choose from gallery').setInputFiles(qrImage)
    await expect(page.getByTestId('receipt-line').first()).toBeVisible()
    await expect(page.getByTestId('receipt-line').first().locator('img.product-thumb')).toHaveAttribute('src', photo)
    await expect(page.getByText('Photos:')).toBeVisible()
    expect(await noHorizontalScroll(page)).toBe(true)
  })
})

test.describe('photo sync loop', () => {
  test('syncs while pending, refreshes the list and stops when nothing is pending', async ({ page }) => {
    await base(page)
    const pending = { ...milk, photoPending: true }
    let syncs = 0
    let products = [pending]
    await page.route('**/families/me/products', (r) => r.fulfill({ json: products }))
    await page.route('**/families/me/shopping-list', (r) => r.fulfill({ json: [] }))
    await page.route('**/families/me/product-photos/sync', (r) => {
      syncs++
      products = [{ ...milk, photoUrl: photo, photoPending: false }]
      return r.fulfill({ json: { processed: 1, pending: 0 } })
    })
    await page.goto('/')
    await openShopping(page, 'Products')
    await expect(page.locator('#products img.product-thumb')).toHaveAttribute('src', photo)
    await page.waitForTimeout(300)
    expect(syncs).toBe(1)
  })

  test('does not sync when no product is pending', async ({ page }) => {
    await base(page)
    let syncs = 0
    await page.route('**/families/me/products', (r) => r.fulfill({ json: [rice, milk] }))
    await page.route('**/families/me/shopping-list', (r) => r.fulfill({ json: [] }))
    await page.route('**/families/me/product-photos/sync', (r) => { syncs++; return r.fulfill({ json: { processed: 0, pending: 0 } }) })
    await page.goto('/')
    await openShopping(page, 'Products')
    await expect(page.getByRole('listitem').filter({ hasText: 'Rice' })).toBeVisible()
    await page.waitForTimeout(300)
    expect(syncs).toBe(0)
  })

  test('stops at the quota ceiling and keeps the pending icon', async ({ page }) => {
    await base(page)
    let syncs = 0
    await page.route('**/families/me/products', (r) => r.fulfill({ json: [{ ...milk, photoPending: true }] }))
    await page.route('**/families/me/shopping-list', (r) => r.fulfill({ json: [] }))
    await page.route('**/families/me/product-photos/sync', (r) => { syncs++; return r.fulfill({ json: { processed: 0, pending: 1 } }) })
    await page.goto('/')
    await openShopping(page, 'Products')
    await expect(page.locator('#products .product-thumb--icon')).toHaveText('🧀')
    await page.waitForTimeout(500)
    expect(syncs).toBe(1)
  })
})

test('a photo refresh sent before a removal does not bring the product back (040)', async ({ page }) => {
  await base(page)
  const pending = { productId: rice.id, name: 'Rice', category: 'pantry_staples', unit: 'unidade', status: 'in_stock',
    adjusted: false, lastPurchaseDate: '2026-12-01', photoUrl: null, photoPending: true }
  const beans = { ...pending, productId: '00000000-0000-4000-8000-000000000013', name: 'Beans', photoPending: false }
  let release = () => {}
  const held = new Promise<void>((resolve) => { release = resolve })
  // A leitura da despensa depois do lote de fotos é a recarga (a do painel e a da tela vêm antes).
  let synced = false
  await page.route('**/families/me/products', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/product-photos/sync', (r) => { synced = true; return r.fulfill({ json: { processed: 1, pending: 0 } }) })
  await page.route('**/families/me/pantry/products/*/removal', (r) => r.fulfill({ status: 204 }))
  await page.route('**/families/me/pantry', async (r) => {
    if (synced) await held
    await r.fulfill({ json: [pending, beans] })
  })
  const refresh = page.waitForRequest((request) => request.url().endsWith('/families/me/pantry') && synced)
  await page.goto('/')
  await openPantry(page)
  await refresh
  await openProductCard(page, /^Rice, /)
  await page.getByRole('button', { name: 'Remove Rice from pantry' }).click()
  await expect(page.getByText('Removed Rice')).toBeVisible()
  const answered = page.waitForResponse((response) => response.url().endsWith('/families/me/pantry'))
  release()
  await answered
  await expect(page.locator('.product-grid > li').filter({ hasText: 'Beans' })).toBeVisible()
  await expect(page.locator('.product-grid > li').filter({ hasText: 'Rice' })).toHaveCount(0)
})
