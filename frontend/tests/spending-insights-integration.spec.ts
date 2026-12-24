import { expect, test, type Page } from '@playwright/test'

// Feature 032 com backend real: compras em dois meses e conferência na tela, sem escrita pela tela.
async function createFamily(page: Page) {
  const email = `insights-${crypto.randomUUID()}@example.test`
  const password = 'Valid123!'
  expect((await page.request.post('/auth/register', { data: { email, password } })).ok()).toBe(true)
  expect((await page.request.post('/auth/login', { data: { email, password } })).ok()).toBe(true)
  expect((await page.request.put('/auth/me/language', { data: { language: 'en' } })).status()).toBe(204)
  expect((await page.request.post('/families', { data: { name: 'Insights family' } })).ok()).toBe(true)
}

async function created(page: Page, path: string, data: object): Promise<string> {
  const response = await page.request.post(path, { data })
  expect(response.status()).toBe(201)
  return (await response.json()).id as string
}

const iso = (date: Date, day: number) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`

test('shows totals and category from real purchases in two months', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await createFamily(page)
  const milk = await created(page, '/families/me/products', { name: 'Milk', category: 'dairy_eggs_deli', unit: 'litro' })
  const market = await created(page, '/families/me/stores', { name: 'Market' })
  const now = new Date()
  const previous = new Date(now.getFullYear(), now.getMonth() - 1, 1)
  await created(page, '/families/me/purchases', { date: iso(previous, 1), storeId: market, items: [{ productId: milk, quantity: '2', unitPrice: '5.00' }] })
  await created(page, '/families/me/purchases', { date: iso(now, 1), storeId: market, items: [{ productId: milk, quantity: '3', unitPrice: '5.00' }] })

  const writes: string[] = []
  page.on('request', (request) => { if (request.method() !== 'GET') writes.push(request.method()) })
  await page.goto('/#insights')
  await expect(page.getByRole('heading', { name: 'Insights', level: 1 })).toBeVisible()
  const total = page.locator('.insight-card').filter({ hasText: 'Spent in the month' })
  await expect(total).toContainText('R$ 15.00')
  await expect(total).toContainText(/\+50% vs 1 to \d+ [A-Z][a-z]+/)
  await expect(page.locator('.panel').filter({ has: page.getByRole('heading', { name: 'Where the money went' }) })).toContainText('Dairy, Eggs & Deli')
  await expect(page.locator('.panel').filter({ has: page.getByRole('heading', { name: 'Markets' }) })).toContainText('Market')
  await page.getByRole('button', { name: 'Previous month' }).click()
  await expect(total).toContainText('R$ 10.00')
  expect(writes).toEqual([])
})
