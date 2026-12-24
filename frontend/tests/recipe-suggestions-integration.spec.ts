import { expect, test } from '@playwright/test'
import { openRecipes } from './helpers'

test('suggests recipes from real purchases and shows the missing ingredients', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  const email = `recipes-${crypto.randomUUID()}@example.test`
  const password = 'Valid123!'
  expect((await page.request.post('/auth/register', { data: { email, password } })).ok()).toBe(true)
  expect((await page.request.post('/auth/login', { data: { email, password } })).ok()).toBe(true)
  expect((await page.request.put('/auth/me/language', { data: { language: 'en' } })).status()).toBe(204)
  expect((await page.request.post('/families', { data: { name: 'Recipes family' } })).ok()).toBe(true)
  const store = await (await page.request.post('/families/me/stores', { data: { name: 'Market' } })).json() as { id: string }
  const date = new Date().toLocaleDateString('en-CA')

  await page.goto('/')
  await openRecipes(page)
  await expect(page.getByText('Register purchases to get recipe suggestions.')).toBeVisible()

  for (const name of ['Ovos', 'Queijo mussarela']) {
    const product = await (await page.request.post('/families/me/products',
      { data: { name, category: 'pantry_staples', unit: 'unidade' } })).json() as { id: string }
    const purchase = await page.request.post('/families/me/purchases', { data: {
      date, storeId: store.id, items: [{ productId: product.id, quantity: '1', unitPrice: '5.00' }],
    } })
    expect(purchase.status()).toBe(201)
  }

  const writes: string[] = []
  page.on('request', (request) => { if (request.method() !== 'GET') writes.push(request.method()) })
  await page.reload()
  await openRecipes(page)
  const omelete = page.getByRole('listitem').filter({ hasText: 'Omelete de queijo' })
  await expect(omelete).toContainText('You have everything')
  const pasta = page.getByRole('listitem').filter({ hasText: 'Macarrão com queijo' })
  await expect(pasta).toContainText('3 missing')
  await pasta.getByRole('button').click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByText(/Macarrão — 250 g/)).toContainText('Missing')
  await expect(dialog.getByText(/Queijo — 150 g/)).toContainText('Have')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('listitem').filter({ hasText: 'Macarrão ao alho e óleo' })).toHaveCount(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  expect(writes).toEqual([])
})
