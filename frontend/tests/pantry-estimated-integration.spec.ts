import { expect, test, type Page } from '@playwright/test'
import { openPantry, openProductCard } from './helpers'

function daysAgo(days: number) {
  const date = new Date()
  date.setDate(date.getDate() - days)
  return date.toLocaleDateString('en-CA')
}

async function buy(page: Page, storeId: string, productId: string, date: string) {
  const response = await page.request.post('/families/me/purchases', { data: {
    date, storeId, items: [{ productId, quantity: '1', unitPrice: '5.00' }],
  } })
  expect(response.status()).toBe(201)
}

test('estimates the status from real purchases and adjusts a product', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  const email = `pantry-${crypto.randomUUID()}@example.test`
  const password = 'Valid123!'
  expect((await page.request.post('/auth/register', { data: { email, password } })).ok()).toBe(true)
  expect((await page.request.post('/auth/login', { data: { email, password } })).ok()).toBe(true)
  expect((await page.request.put('/auth/me/language', { data: { language: 'en' } })).status()).toBe(204)
  expect((await page.request.post('/families', { data: { name: 'Pantry family' } })).ok()).toBe(true)
  const create = async (name: string) => (await (await page.request.post('/families/me/products',
    { data: { name, category: 'pantry_staples', unit: 'quilograma' } })).json() as { id: string }).id
  const rice = await create('Rice')
  const coffee = await create('Coffee')
  await create('Never bought')
  const store = await (await page.request.post('/families/me/stores', { data: { name: 'Market' } })).json() as { id: string }
  await buy(page, store.id, rice, daysAgo(20))
  await buy(page, store.id, rice, daysAgo(2))
  await buy(page, store.id, coffee, daysAgo(60))

  await page.goto('/')
  await openPantry(page)
  const panel = page.getByRole('dialog', { name: /^Actions for / })
  const card = (name: string) => page.getByRole('listitem').filter({ hasText: name })
  await expect(page.getByRole('listitem')).toHaveCount(2)
  await expect(card('Rice')).toContainText('In stock')
  await expect(card('Coffee')).toContainText('Out of stock')
  await expect(card('Never bought')).toHaveCount(0)
  await expect(page.getByText('Showing 2 of 2 products')).toBeVisible()

  await openProductCard(page, /^Coffee, /)
  await panel.getByRole('button', { name: 'Still have' }).click()
  await expect(card('Coffee')).toContainText('In stock')
  await expect(panel).toContainText('Adjusted manually')
  await openProductCard(page, /^Rice, /)
  await panel.getByRole('button', { name: 'Ran out' }).click()
  await expect(card('Rice')).toContainText('Out of stock')

  await page.reload()
  await openPantry(page)
  await openProductCard(page, /^Coffee, /)
  await expect(panel).toContainText('Adjusted manually')
  await expect(card('Rice')).toContainText('Out of stock')

  await buy(page, store.id, rice, daysAgo(0))
  await page.reload()
  await openPantry(page)
  await expect(card('Rice')).toContainText('In stock')
  await openProductCard(page, /^Rice, /)
  await expect(panel).not.toContainText('Adjusted manually')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
})
