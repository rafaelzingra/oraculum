import { expect, test, type Page } from '@playwright/test'
import { openProducts, openShopping } from './helpers'

// Feature 083: cada tela vazia mostra a frase e o botão do próximo passo.
async function setup(page: Page, products: object[] = []) {
  await page.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (r) => r.fulfill({ json: { id: 'user', email: 'person@example.com' } }))
  await page.route('**/families/me', (r) => r.fulfill({ json: { id: 'family', name: 'Family' } }))
  await page.route('**/families/me/members', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/products', (r) => r.fulfill({ json: products }))
  await page.route('**/families/me/purchases', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/stores', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list/suggestions', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list', (r) => r.fulfill({ json: [] }))
}

test('Insights without purchases offers Read receipt', async ({ page }) => {
  await setup(page)
  await page.goto('/#insights')
  await expect(page.getByText('No purchases yet.')).toBeVisible()
  await page.getByRole('button', { name: 'Read receipt' }).click()
  await expect(page).toHaveURL(/#shopping-list\/receipt$/)
})

test('Purchase history without purchases offers Read receipt', async ({ page }) => {
  await setup(page)
  await page.goto('/')
  await openShopping(page, 'Purchase history')
  await expect(page.getByText('No purchases yet.')).toBeVisible()
  await page.getByRole('button', { name: 'Read receipt' }).click()
  await expect(page).toHaveURL(/#shopping-list\/receipt$/)
})

test('Products without products offers Register product, which opens the form', async ({ page }) => {
  await setup(page)
  await page.goto('/')
  await openProducts(page)
  await expect(page.getByText('No products yet.')).toBeVisible()
  await page.getByRole('button', { name: 'Register product' }).click()
  await expect(page.getByLabel('Product name')).toBeVisible()
  await expect(page.getByLabel('Product name')).toBeFocused()
})

test('an empty list offers Add product, which focuses the search', async ({ page }) => {
  await setup(page, [{ id: '10000000-0000-4000-8000-000000000001', name: 'Milk', category: 'other', unit: 'litro' }])
  await page.goto('/')
  await openShopping(page, 'Shopping list')
  await expect(page.getByText('No shopping list items yet.')).toBeVisible()
  await page.getByRole('button', { name: 'Add product', exact: true }).click()
  await expect(page.getByRole('combobox', { name: 'Product', exact: true })).toBeFocused()
})

test('an empty list without products sends to the product registration', async ({ page }) => {
  await setup(page)
  await page.goto('/')
  await openShopping(page, 'Shopping list')
  await page.getByRole('button', { name: 'Add product', exact: true }).click()
  await expect(page).toHaveURL(/#settings\/products$/)
})

test('the empty-state texts exist in pt', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('oraculum.language', 'pt'))
  await setup(page)
  await page.goto('/#insights')
  await expect(page.getByRole('button', { name: 'Ler cupom' })).toBeVisible()
})
