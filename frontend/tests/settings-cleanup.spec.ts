import { expect, test, type Page } from '@playwright/test'
import { openProducts, withSummary } from './helpers'

// Feature 082: alvos de toque >= 44 px nas três abas e aba Mercados curta em 360 px.
const members = [
  { id: 'm-1', name: 'Ana Silva', responsible: true, primary: true, gender: 'FEMALE' },
  { id: 'm-2', name: 'Bia', responsible: false, primary: false, gender: 'UNSPECIFIED' },
]
const stores = [{ id: '00000000-0000-4000-8000-000000000001', name: 'Corner Shop' }, { id: '00000000-0000-4000-8000-000000000002', name: 'Big Market' }]
const products = [{ id: '00000000-0000-4000-8000-000000000021', name: 'Milk', category: 'dairy_eggs_deli', unit: 'litro' }, { id: '00000000-0000-4000-8000-000000000022', name: 'Rice', category: 'pantry_staples', unit: 'unidade' }]
const purchases = Array.from({ length: 14 }, (_, index) => withSummary({
  id: `00000000-0000-4000-8000-0000000002${String(index).padStart(2, '0')}`,
  date: `2026-03-${String(index + 1).padStart(2, '0')}`,
  store: stores[index % 2],
  items: [{ product: products[0], quantity: '1.000', unitPrice: '2.50' }],
}))

async function setup(page: Page, width: number) {
  await page.setViewportSize({ width, height: width < 700 ? 780 : 900 })
  await page.route('**/actuator/health', (route) => route.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (route) => route.fulfill({ json: { id: 'user', email: 'person@example.com' } }))
  await page.route('**/families/me', (route) => route.fulfill({ json: { id: 'family', name: 'Family Silva' } }))
  await page.route('**/families/me/members', (route) => route.fulfill({ json: members }))
  await page.route('**/families/me/stores', (route) => route.fulfill({ json: stores }))
  await page.route('**/families/me/purchases', (route) => route.fulfill({ json: purchases }))
  await page.route('**/families/me/products', (route) => route.fulfill({ json: products }))
  await page.route('**/families/me/shopping-list/suggestions', (route) => route.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list', (route) => route.fulfill({ json: [] }))
  await page.route('**/families/me/pantry', (route) => route.fulfill({ json: [] }))
}

async function expectTargets(page: Page, selector: string) {
  const boxes = await page.locator(selector).evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().height))
  expect(boxes.length).toBeGreaterThan(0)
  for (const height of boxes) expect(height).toBeGreaterThanOrEqual(44)
}

for (const width of [360, 1440]) {
  test(`Family: touch targets are at least 44 px high (${width} px)`, async ({ page }) => {
    await setup(page, width)
    await page.goto('/#family')
    await expect(page.getByRole('button', { name: /^Ana Silva/ })).toBeVisible()
    await expectTargets(page, '#members .settings-row')
    await expectTargets(page, '.settings-add')
    await page.getByRole('button', { name: /^Bia/ }).click()
    await expectTargets(page, '.day-dialog .button')
    await expectTargets(page, '.day-dialog .binary-control')
    await page.getByRole('button', { name: 'Edit Bia' }).click()
    await expectTargets(page, '.day-dialog .field input, .day-dialog .field select')
  })

  test(`Markets: touch targets are at least 44 px high (${width} px)`, async ({ page }) => {
    await setup(page, width)
    await page.goto('/#markets')
    await expect(page.getByRole('button', { name: /^Corner Shop/ })).toBeVisible()
    await expectTargets(page, '.settings-row')
    await expectTargets(page, '.settings-add')
    await page.getByRole('button', { name: /^Corner Shop/ }).click()
    await expectTargets(page, '.day-dialog .button')
    await page.getByRole('button', { name: 'Edit Corner Shop' }).click()
    await expectTargets(page, '.day-dialog .field input')
  })

  test(`Products: touch targets are at least 44 px high (${width} px)`, async ({ page }) => {
    await setup(page, width)
    await page.goto('/')
    await openProducts(page)
    await expect(page.getByRole('button', { name: 'Milk, Dairy, Eggs & Deli, L', exact: true })).toBeVisible()
    await expectTargets(page, '.product-card')
    await page.getByRole('button', { name: 'Milk, Dairy, Eggs & Deli, L', exact: true }).click()
    await expectTargets(page, '.day-dialog .button')
  })
}

test('the Markets tab with 14 purchases is shorter than two screens at 360 px', async ({ page }) => {
  await setup(page, 360)
  await page.goto('/#markets')
  await expect(page.getByRole('button', { name: /^Corner Shop/ })).toBeVisible()
  const height = await page.evaluate(() => document.documentElement.scrollHeight)
  expect(height).toBeLessThan(2 * 780)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
})
