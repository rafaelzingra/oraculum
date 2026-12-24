import { expect, test, type Page } from '@playwright/test'
import { chooseProduct, goToShoppingTile, openShopping } from './helpers'

// Feature 075: caixa de busca no registro de compra (US3).
const milk = { id: '00000000-0000-4000-8000-000000000002', name: 'Milk', category: 'dairy_eggs_deli', unit: 'litro' }
const bread = { id: '00000000-0000-4000-8000-000000000004', name: 'Whole bread', category: 'bakery', unit: 'unidade' }
const store = { id: '00000000-0000-4000-8000-000000000001', name: 'Market' }

async function setup(page: Page, products: () => unknown[]) {
  await page.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (r) => r.fulfill({ json: { id: 'user', email: 'person@example.com' } }))
  await page.route('**/families/me', (r) => r.fulfill({ json: { id: 'family', name: 'Family' } }))
  await page.route('**/families/me/members', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/products', (r) => r.fulfill({ json: products() }))
  await page.route('**/families/me/stores', (r) => r.fulfill({ json: [store] }))
  await page.route('**/families/me/purchases', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list/suggestions', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list', (r) => r.fulfill({ json: [] }))
}

test('chooses a product, replaces it by typing and keeps the draft when the catalog changes in another tab', async ({ page }) => {
  let catalog: unknown[] = [milk]
  await setup(page, () => catalog)
  await page.goto('/')
  await openShopping(page)
  await goToShoppingTile(page, 'Manual purchase')
  await page.getByLabel('Purchase date').fill('2026-01-01')
  await page.getByLabel('Quantity 1').fill('2')

  const box = page.getByRole('combobox', { name: 'Purchase product 1' })
  await chooseProduct(box, 'milk')
  await expect(box).toHaveValue('Milk')
  await expect(page.getByRole('listbox')).toHaveCount(0)

  await box.fill('bread')
  await expect(page.locator('.product-search__none')).toContainText('No product found')
  const link = page.getByRole('link', { name: 'Add in Products' })
  await expect(link).toHaveAttribute('target', '_blank')
  await expect(link).toHaveAttribute('href', '#settings/products')

  // Outra aba cadastra o produto; ao voltar o foco para esta aba o catálogo recarrega e o rascunho continua.
  catalog = [milk, bread]
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  await box.fill('')
  await box.fill('bread')
  await expect(page.getByRole('option', { name: /Whole bread/ })).toBeVisible()
  await page.getByRole('option', { name: /Whole bread/ }).click()
  await expect(box).toHaveValue('Whole bread')
  await expect(page.getByLabel('Purchase date')).toHaveValue('2026-01-01')
  await expect(page.getByLabel('Quantity 1')).toHaveValue('2')
})

test('typing after a choice clears the product and registering is blocked', async ({ page }) => {
  await setup(page, () => [milk])
  await page.goto('/')
  await openShopping(page)
  await goToShoppingTile(page, 'Manual purchase')
  await page.getByLabel('Purchase date').fill('2026-01-01')
  await page.getByLabel('Purchase store').selectOption(store.id)
  await page.getByLabel('Quantity 1').fill('1')
  await page.getByLabel('Unit price 1').fill('2')
  const box = page.getByRole('combobox', { name: 'Purchase product 1' })
  await chooseProduct(box, 'milk')
  await box.fill('mil')
  await page.getByRole('button', { name: 'Register purchase' }).click()
  await expect(page.getByText('Purchase registered.')).toHaveCount(0)
  await box.press('ArrowDown')
  await box.press('Enter')
  await expect(box).toHaveValue('Milk')
})
