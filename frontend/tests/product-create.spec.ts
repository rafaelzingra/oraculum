import { expect, test, type Page, type Route } from '@playwright/test'
import { openProducts, openProductForm, openShopping } from './helpers'

const productId = 'c4044342-d9f1-4291-b839-5aa9a476d103'

async function authenticatedFamily(page: Page) {
  await page.route('**/actuator/health', (route) => route.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (route) => route.fulfill({ json: { id: 'user-1', email: 'person@example.com' } }))
  await page.route('**/families/me', (route) => route.fulfill({ json: { id: 'family-1', name: 'Family' } }))
  await page.route('**/families/me/members', (route) => route.fulfill({ json: [] }))
}

async function fillProduct(page: Page, name = 'Milk', category = 'dairy_eggs_deli', unit = 'litro') {
  await openProductForm(page)
  await page.getByLabel('Product name').fill(name)
  await page.getByLabel('Product category').selectOption(category)
  await page.getByLabel('Product unit').selectOption(unit)
}

test('creates a normalized product with any available unit and can cancel', async ({ page }) => {
  await authenticatedFamily(page)
  const submitted: string[] = []
  await page.route('**/families/me/products', async (route: Route) => {
    if (route.request().method() === 'GET') return route.fulfill({ json: [] })
    const body = route.request().postDataJSON()
    submitted.push(body.unit)
    expect(body.name).toBe('Green  Tea')
    expect(body.category).toBe('beverages')
    return route.fulfill({ status: 201, json: { id: productId, ...body } })
  })
  await page.goto('/')
  await openProducts(page)
  const units = ['unidade', 'grama', 'quilograma', 'mililitro', 'litro']
  await openProductForm(page)
  await expect(page.getByLabel('Product unit').locator('option[value]')).toHaveCount(6)
  for (const unit of units) {
    await fillProduct(page, ' \u00a0Green  Tea\ufeff ', 'beverages', unit)
    await page.getByRole('button', { name: 'Create product' }).click()
    await expect(page.getByText('Product created.')).toBeVisible()
  }
  await fillProduct(page)
  await page.getByRole('button', { name: 'Cancel product' }).click()
  await expect(page.getByLabel('Product name')).toHaveCount(0)
  await openProductForm(page)
  await expect(page.getByLabel('Product name')).toHaveValue('')
  await expect(page.getByLabel('Product category')).toHaveValue('')
  expect(submitted).toEqual(units)
})
