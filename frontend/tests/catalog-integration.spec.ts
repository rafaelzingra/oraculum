import { expect, test, type Page } from '@playwright/test'
import { openProducts, openMarkets, openPantry, openShopping, openProductCard } from './helpers'

async function setupFamily(page: Page) {
  const email = `catalog-${crypto.randomUUID()}@example.test`
  const password = 'Valid123!'
  expect((await page.request.post('/auth/register', { data: { email, password } })).ok()).toBe(true)
  expect((await page.request.post('/auth/login', { data: { email, password } })).ok()).toBe(true)
  expect((await page.request.put('/auth/me/language', { data: { language: 'en' } })).status()).toBe(204)
  expect((await page.request.post('/families', { data: { name: 'Catalog family' } })).ok()).toBe(true)
  const product = await (await page.request.post('/families/me/products',
    { data: { name: 'Milk', category: 'other', unit: 'litro' } })).json() as { id: string }
  const store = await (await page.request.post('/families/me/stores', { data: { name: 'Marked' } })).json() as { id: string }
  expect((await page.request.post('/families/me/purchases', { data: {
    date: '2026-12-12', storeId: store.id, items: [{ productId: product.id, quantity: '1', unitPrice: '5.00' }],
  } })).status()).toBe(201)
  expect((await page.request.post('/families/me/shopping-list/items', { data: { productId: product.id } })).status()).toBe(201)
  return { product, store }
}

test('edits shown everywhere, deletion refused while in use and allowed when unused', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  const { product, store } = await setupFamily(page)
  await page.goto('/')

  await openProducts(page)
  await openProductCard(page, 'Milk, Other, L')
  await page.getByRole('button', { name: 'Edit Milk, Other, L' }).click()
  await page.getByLabel('Edit product name').fill('Whole milk')
  await page.getByLabel('Edit product category').selectOption({ label: 'Dairy, Eggs & Deli' })
  await page.getByRole('button', { name: 'Save product changes' }).click()
  await expect(page.getByText('Product updated.')).toBeVisible()

  await page.getByRole('button', { name: 'Delete Whole milk, Dairy, Eggs & Deli, L' }).click()
  await page.getByRole('button', { name: `Confirm delete Whole milk, Dairy, Eggs & Deli, L` }).click()
  await expect(page.getByText('Used in 1 purchase and the shopping list. It cannot be deleted.')).toBeVisible()

  await page.reload()
  await openShopping(page, 'Shopping list')
  await expect(page.getByRole('region', { name: 'Needed items' }).getByText('Whole milk')).toBeVisible()
  await openPantry(page)
  await expect(page.getByRole('button', { name: /^Whole milk, / })).toBeVisible()

  await openMarkets(page)
  await page.getByRole('button', { name: /^Marked/ }).click()
  await page.getByRole('button', { name: 'Edit Marked' }).click()
  await page.getByLabel('Edit store name').fill('Market')
  await page.getByRole('button', { name: 'Save store changes' }).click()
  await expect(page.getByText('Store updated.')).toBeVisible()
  await page.reload()
  await openMarkets(page)
  await page.getByRole('button', { name: /^Market/ }).click()
  await expect(page.getByRole('dialog', { name: 'Market' })).toBeVisible()
  await page.getByRole('button', { name: /^Show details of the purchase/ }).click()
  await expect(page.locator('.purchase-items')).toContainText('Whole milk')
  await page.getByRole('button', { name: 'Delete Market' }).click()
  await page.getByRole('button', { name: 'Confirm delete Market' }).click()
  await expect(page.getByText('Used in 1 purchase. It cannot be deleted.')).toBeVisible()

  const unused = await (await page.request.post('/families/me/products',
    { data: { name: 'Unused', category: 'cleaning', unit: 'unidade' } })).json() as { id: string }
  await page.reload()
  await openProducts(page)
  await openProductCard(page, 'Unused, Cleaning, ea')
  await page.getByRole('button', { name: 'Delete Unused, Cleaning, ea' }).click()
  await page.getByRole('button', { name: `Confirm delete Unused, Cleaning, ea` }).click()
  await expect(page.getByText('Product deleted.')).toBeVisible()
  await openShopping(page, 'Shopping list')
  await page.getByRole('combobox', { name: 'Product', exact: true }).fill('Unused')
  await expect(page.getByRole('option').filter({ hasText: /^Unused/ })).toHaveCount(0)
  const products = await (await page.request.get('/families/me/products')).json() as { id: string }[]
  expect(products.map((item) => item.id)).toEqual([product.id])
})
