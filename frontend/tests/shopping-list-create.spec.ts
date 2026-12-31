import { expect, test, type Page } from '@playwright/test'
import { chooseProduct, openShopping } from './helpers'

const productId = 'a4044342-d9f1-4291-b839-5aa9a476d103'
const itemId = 'b4044342-d9f1-4291-b839-5aa9a476d103'
const product = { id: productId, name: 'Milk', category: 'dairy_eggs_deli', unit: 'litro' }

async function authenticatedFamily(page: Page) {
  await page.route('**/actuator/health', (route) => route.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (route) => route.fulfill({ json: { id: 'user-1', email: 'person@example.com' } }))
  await page.route('**/families/me', (route) => route.fulfill({ json: { id: 'family-1', name: 'Family' } }))
  await page.route('**/families/me/members', (route) => route.fulfill({ json: [] }))
  await page.route('**/families/me/products', (route) => route.fulfill({ json: [product] }))
}

function shoppingItem(status: 'necessary' | 'completed' = 'necessary') {
  return { ...product, id: itemId, productId, status, fixed: false }
}

test('adds a catalog product and avoids a duplicate list entry', async ({ page }) => {
  await authenticatedFamily(page)
  let items: ReturnType<typeof shoppingItem>[] = []
  await page.route('**/families/me/shopping-list/suggestions', (route) => route.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list', (route) => route.fulfill({ json: items }))
  await page.route('**/families/me/shopping-list/items', async (route) => {
    if (route.request().method() !== 'POST') return route.fallback()
    if (items.length === 0) {
      items = [shoppingItem()]
      return route.fulfill({ status: 201, json: items[0] })
    }
    return route.fulfill({ status: 200, json: items[0] })
  })

  await page.goto('/')
  await openShopping(page, 'Shopping list')
  const box = page.getByRole('combobox', { name: 'Product', exact: true })
  await box.fill('zzz')
  await expect(page.locator('.product-search__none')).toContainText('No product found')
  await expect(page.getByRole('link', { name: 'Add in Products' })).toHaveCount(0)
  await expect(page.getByRole('option', { name: 'Add «zzz»' })).toBeVisible()
  await expect(page.getByText('No shopping list items yet.')).toBeVisible()

  await box.fill('')
  await chooseProduct(box, 'milk')
  const needed = page.getByRole('region', { name: 'Needed items' })
  await expect(needed.getByRole('listitem')).toHaveCount(1)
  await expect(needed).toContainText('Milk')
  await expect(box).toHaveValue('')
  await expect(box).toBeFocused()

  await box.fill('milk')
  await expect(page.getByRole('option', { name: /already on the list/ })).toBeVisible()
  await page.getByRole('option').first().click()
  await expect(needed.getByRole('listitem')).toHaveCount(1)
})
