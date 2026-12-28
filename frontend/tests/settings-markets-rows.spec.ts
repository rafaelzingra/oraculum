import { expect, test, type Page } from '@playwright/test'
import { withSummary } from './helpers'

// Feature 082 (US3): a aba Mercados é uma lista de linhas; ações, formulário e compras ficam em janelas.
const stores = [
  { id: '00000000-0000-4000-8000-000000000001', name: 'Corner Shop' },
  { id: '00000000-0000-4000-8000-000000000002', name: 'Big Market' },
]
const product = { id: '00000000-0000-4000-8000-000000000010', name: 'Milk', category: 'pantry_staples', unit: 'litro' }

function purchase(index: number, store: typeof stores[number]) {
  return withSummary({
    id: `00000000-0000-4000-8000-0000000001${String(index).padStart(2, '0')}`,
    date: `2026-03-${String(index + 1).padStart(2, '0')}`,
    store,
    items: [{ product, quantity: '1.000', unitPrice: '2.50' }],
  })
}

async function open(page: Page, options: { purchases?: ReturnType<typeof purchase>[]; purchasesFail?: boolean } = {}) {
  let purchaseReads = 0
  await page.route('**/actuator/health', (route) => route.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (route) => route.fulfill({ json: { id: 'user', email: 'person@example.com' } }))
  await page.route('**/families/me', (route) => route.fulfill({ json: { id: 'family', name: 'Family' } }))
  await page.route('**/families/me/members', (route) => route.fulfill({ json: [] }))
  await page.route('**/families/me/stores', (route) => route.fulfill({ json: stores }))
  await page.route('**/families/me/purchases', (route) => {
    purchaseReads += 1
    if (options.purchasesFail && purchaseReads === 1) return route.fulfill({ status: 500, json: { error: 'x' } })
    return route.fulfill({ json: options.purchases ?? [] })
  })
  await page.goto('/#markets')
  await expect(page.getByRole('heading', { name: 'Markets', level: 2 })).toBeVisible()
}

test('the market window has the actions and the purchases, and the page has no old blocks', async ({ page }) => {
  await open(page, { purchases: [purchase(1, stores[0]), purchase(2, stores[0])] })
  await expect(page.getByLabel('Store name')).toHaveCount(0)
  await expect(page.locator('.recent-market')).toHaveCount(0)
  await page.getByRole('button', { name: /^Corner Shop/ }).click()
  const dialog = page.getByRole('dialog', { name: 'Corner Shop' })
  await expect(dialog.getByRole('button', { name: 'Edit Corner Shop' })).toBeVisible()
  await expect(dialog.getByRole('button', { name: 'Delete Corner Shop' })).toBeVisible()
  await expect(dialog.locator('.purchase-entry')).toHaveCount(2)
  await dialog.getByRole('button', { name: 'Delete Corner Shop' }).click()
  await expect(dialog.getByText('Delete Corner Shop?')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
})

test('a store without purchases says so in the window', async ({ page }) => {
  await open(page, { purchases: [purchase(1, stores[0])] })
  await page.getByRole('button', { name: /^Big Market/ }).click()
  await expect(page.getByRole('dialog', { name: 'Big Market' }).getByText('No purchases recorded for this store.')).toBeVisible()
})

test('a purchases error appears inside the window with Try again', async ({ page }) => {
  await open(page, { purchases: [purchase(1, stores[0])], purchasesFail: true })
  await page.getByRole('button', { name: /^Corner Shop/ }).click()
  const dialog = page.getByRole('dialog', { name: 'Corner Shop' })
  await expect(dialog.getByRole('alert')).toBeVisible()
  await dialog.getByRole('button', { name: 'Try again' }).click()
  await expect(dialog.locator('.purchase-entry')).toHaveCount(1)
})
