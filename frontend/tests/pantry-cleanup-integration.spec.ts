import { expect, test } from '@playwright/test'
import { openPantry, openProductCard } from './helpers'

function daysAgo(days: number) {
  const date = new Date()
  date.setDate(date.getDate() - days)
  return date.toLocaleDateString('en-CA')
}

test('removes a product from the pantry and suggestions, then undoes it', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  const email = `cleanup-${crypto.randomUUID()}@example.test`
  const password = 'Valid123!'
  expect((await page.request.post('/auth/register', { data: { email, password } })).ok()).toBe(true)
  expect((await page.request.post('/auth/login', { data: { email, password } })).ok()).toBe(true)
  expect((await page.request.put('/auth/me/language', { data: { language: 'en' } })).status()).toBe(204)
  expect((await page.request.post('/families', { data: { name: 'Cleanup family' } })).ok()).toBe(true)
  const rice = (await (await page.request.post('/families/me/products',
    { data: { name: 'Rice', category: 'pantry_staples', unit: 'quilograma' } })).json() as { id: string }).id
  const store = await (await page.request.post('/families/me/stores', { data: { name: 'Market' } })).json() as { id: string }
  for (const days of [70, 40]) {
    const response = await page.request.post('/families/me/purchases', { data: {
      date: daysAgo(days), storeId: store.id, items: [{ productId: rice, quantity: '1', unitPrice: '5.00' }],
    } })
    expect(response.status()).toBe(201)
  }
  const suggestions = async () => (await (await page.request.get('/families/me/shopping-list/suggestions')).json() as unknown[]).length
  expect(await suggestions()).toBe(1)

  await page.goto('/')
  await openPantry(page)
  const card = page.getByRole('listitem').filter({ hasText: 'Rice' })
  await expect(card).toBeVisible()
  await openProductCard(page, /^Rice, /)
  await page.getByRole('button', { name: 'Remove Rice from pantry' }).click()
  await expect(page.getByText('Removed Rice')).toBeVisible()
  await expect(card).toHaveCount(0)
  expect(await suggestions()).toBe(0)

  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(card).toBeVisible()
  await expect(page.getByText('Removed Rice')).toHaveCount(0)
  expect(await suggestions()).toBe(1)

  await page.reload()
  await openPantry(page)
  await expect(card).toBeVisible()
  await openProductCard(page, /^Rice, /)
  await page.getByRole('button', { name: 'Remove Rice from pantry' }).click()
  // Espera a remoção gravar: recarregar antes cancela o PUT em voo.
  await expect(page.getByText('Removed Rice')).toBeVisible()
  await page.reload()
  await openPantry(page)
  await expect(card).toHaveCount(0)
})
