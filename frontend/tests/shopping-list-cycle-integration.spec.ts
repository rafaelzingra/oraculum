import { expect, test, type Page } from '@playwright/test'
import { openShopping } from './helpers'

// Feature 025 com backend real: fixar, registrar a compra e ver só o fixo na lista.
async function created(page: Page, path: string, data: object): Promise<string> {
  const response = await page.request.post(path, { data })
  expect(response.status()).toBe(201)
  return (await response.json()).id as string
}

test('keeps only the fixed item after a purchase and readds without duplicating', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 360, height: 800 })
  const email = `cycle-${crypto.randomUUID()}@example.test`
  expect((await page.request.post('/auth/register', { data: { email, password: 'Valid123!' } })).ok()).toBe(true)
  expect((await page.request.post('/auth/login', { data: { email, password: 'Valid123!' } })).ok()).toBe(true)
  expect((await page.request.put('/auth/me/language', { data: { language: 'en' } })).status()).toBe(204)
  expect((await page.request.post('/families', { data: { name: 'Cycle family' } })).ok()).toBe(true)
  const rice = await created(page, '/families/me/products', { name: 'Rice', category: 'pantry_staples', unit: 'quilograma' })
  const milk = await created(page, '/families/me/products', { name: 'Milk', category: 'dairy_eggs_deli', unit: 'litro' })
  const market = await created(page, '/families/me/stores', { name: 'Market' })
  const riceItem = await created(page, '/families/me/shopping-list/items', { productId: rice })
  await created(page, '/families/me/shopping-list/items', { productId: milk })
  expect((await page.request.patch(`/families/me/shopping-list/items/${riceItem}/fixed`, { data: { fixed: true } })).status()).toBe(200)
  expect((await page.request.patch(`/families/me/shopping-list/items/${riceItem}/status`, { data: { status: 'completed' } })).status()).toBe(200)

  await page.goto('/')
  await openShopping(page, 'Shopping list')
  await page.getByRole('button', { name: 'Completed (1)' }).click()
  await page.getByRole('region', { name: 'Completed items' }).getByRole('button', { name: 'Rice', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Remove fixed mark from Rice' })).toBeVisible()
  await page.screenshot({ path: testInfo.outputPath('before-purchase.png'), fullPage: true })

  expect((await page.request.post('/families/me/purchases', {
    data: { date: '2026-12-01', storeId: market, items: [{ productId: milk, quantity: '1', unitPrice: '4.50' }] },
  })).status()).toBe(201)
  await page.reload()
  await openShopping(page, 'Shopping list')
  const needed = page.getByRole('region', { name: 'Needed items' })
  await needed.getByRole('button', { name: 'Rice', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Remove fixed mark from Rice' })).toBeVisible()
  await page.screenshot({ path: testInfo.outputPath('after-purchase.png'), fullPage: true })

  const list = await (await page.request.get('/families/me/shopping-list')).json()
  expect(list).toHaveLength(1)
  const readd = await page.request.post('/families/me/shopping-list/items', { data: { productId: rice } })
  expect(readd.status()).toBe(200)
  expect((await readd.json()).fixed).toBe(true)
  const milkAdd = await page.request.post('/families/me/shopping-list/items', { data: { productId: milk } })
  expect(milkAdd.status()).toBe(201)
  expect((await milkAdd.json()).fixed).toBe(false)
})

test('finishes shopping from the button without registering a purchase', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  const email = `finish-${crypto.randomUUID()}@example.test`
  expect((await page.request.post('/auth/register', { data: { email, password: 'Valid123!' } })).ok()).toBe(true)
  expect((await page.request.post('/auth/login', { data: { email, password: 'Valid123!' } })).ok()).toBe(true)
  expect((await page.request.put('/auth/me/language', { data: { language: 'en' } })).status()).toBe(204)
  expect((await page.request.post('/families', { data: { name: 'Finish family' } })).ok()).toBe(true)
  const rice = await created(page, '/families/me/products', { name: 'Rice', category: 'pantry_staples', unit: 'quilograma' })
  const milk = await created(page, '/families/me/products', { name: 'Milk', category: 'dairy_eggs_deli', unit: 'litro' })
  const riceItem = await created(page, '/families/me/shopping-list/items', { productId: rice })
  await created(page, '/families/me/shopping-list/items', { productId: milk })
  expect((await page.request.patch(`/families/me/shopping-list/items/${riceItem}/fixed`, { data: { fixed: true } })).status()).toBe(200)
  expect((await page.request.patch(`/families/me/shopping-list/items/${riceItem}/status`, { data: { status: 'completed' } })).status()).toBe(200)

  await page.goto('/')
  await openShopping(page, 'Shopping list')
  await page.getByRole('button', { name: 'Finish shopping' }).click()
  await page.getByRole('button', { name: 'Finish', exact: true }).click()
  await expect(page.getByText('Shopping finished. Fixed items are needed again.')).toBeVisible()
  const needed = page.getByRole('region', { name: 'Needed items' })
  await expect(needed.getByText('Rice')).toBeVisible()
  await expect(page.getByRole('region', { name: 'Completed items' }).getByText('No completed items.')).toBeVisible()

  const list = await (await page.request.get('/families/me/shopping-list')).json()
  expect(list).toEqual([expect.objectContaining({ id: riceItem, status: 'necessary', fixed: true })])
  expect(await (await page.request.get('/families/me/purchases')).json()).toEqual([])
})
