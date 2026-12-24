import { expect, test, type Page } from '@playwright/test'
import { chooseProduct, goToShoppingTile, openShopping } from './helpers'

async function createFamily(page: Page) {
  const email = `purchase-${crypto.randomUUID()}@example.test`
  const password = 'Valid123!'
  expect((await page.request.post('/auth/register', { data: { email, password } })).ok()).toBe(true)
  expect((await page.request.post('/auth/login', { data: { email, password } })).ok()).toBe(true)
  expect((await page.request.put('/auth/me/language', { data: { language: 'en' } })).status()).toBe(204)
  expect((await page.request.post('/families', { data: { name: 'Purchase family' } })).ok()).toBe(true)
}

test('registers exact values and isolates another family', async ({ page, browser, baseURL }) => {
  await createFamily(page)
  const product = await page.request.post('/families/me/products', {
    data: { name: 'Milk', category: 'pantry_staples', unit: 'litro' },
  })
  expect(product.status()).toBe(201)
  const store = await page.request.post('/families/me/stores', { data: { name: 'Market' } })
  expect(store.status()).toBe(201)
  const otherProduct = await page.request.post('/families/me/products', {
    data: { name: 'Milk', category: 'pantry_staples', unit: 'litro' },
  })
  expect(otherProduct.status()).toBe(201)
  const otherStore = await page.request.post('/families/me/stores', { data: { name: 'Market' } })
  expect(otherStore.status()).toBe(201)
  const productId = (await product.json()).id as string
  const storeId = (await store.json()).id as string
  const otherProductId = (await otherProduct.json()).id as string
  const otherStoreId = (await otherStore.json()).id as string
  await page.goto('/')
  await openShopping(page, 'Purchase history')
  await expect(page.getByText('No purchases yet.')).toBeVisible()
  await goToShoppingTile(page, 'Manual purchase')
  await page.getByLabel('Purchase date').fill('2026-01-01')
  await expect(page.getByLabel('Purchase store').locator(`option[value="${storeId}"]`)).toHaveCount(1)
  await page.getByLabel('Purchase store').selectOption(otherStoreId)
  await chooseProduct(page.getByLabel('Purchase product 1'), 'Milk')
  await page.getByLabel('Quantity 1').fill('1,5')
  await page.getByLabel('Unit price 1').fill('2,50')
  await page.getByRole('button', { name: 'Add item', exact: true }).click()
  await chooseProduct(page.getByLabel('Purchase product 2'), 'Milk', undefined, 1)
  await page.getByLabel('Quantity 2').fill('999999,999')
  await page.getByLabel('Unit price 2').fill('999999,99')
  await page.getByRole('button', { name: 'Add item', exact: true }).click()
  await chooseProduct(page.getByLabel('Purchase product 3'), 'Milk')
  await page.getByLabel('Quantity 3').fill('1')
  await page.getByLabel('Unit price 3').fill('0')
  await page.getByRole('button', { name: 'Register purchase' }).click()
  await expect(page.getByText('Purchase registered.')).toBeVisible()
  await goToShoppingTile(page, 'Purchase history')
  await page.locator('#purchases .purchase-summary').first().click()
  await expect(page.getByText(/1.500 litro — R\$ 2.50/)).toBeVisible()
  await expect(page.getByText(/999999.999 litro — R\$ 999,999.99/)).toBeVisible()
  await expect(page.getByText(/1.000 litro — R\$ 0.00/)).toBeVisible()
  await page.reload()
  await page.locator('#purchases .purchase-summary').first().click()
  await expect(page.getByText(/1.500 litro — R\$ 2.50/)).toBeVisible()

  const other = await browser.newContext({ baseURL })
  try {
    const otherPage = await other.newPage()
    await createFamily(otherPage)
    await otherPage.goto('/')
    await openShopping(otherPage, 'Purchase history')
    await expect(otherPage.getByText('No purchases yet.')).toBeVisible()
    await expect(otherPage.getByText(productId, { exact: false })).toHaveCount(0)
  } finally {
    await other.close()
  }
})
