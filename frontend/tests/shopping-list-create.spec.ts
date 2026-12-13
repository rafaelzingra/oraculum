import { expect, test, type Page } from '@playwright/test'
import { openShopping } from './helpers'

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
  await openShopping(page)
  await page.getByLabel('Product', { exact: true }).selectOption(productId)
  await page.getByRole('button', { name: 'Cancel', exact: true }).click()
  await expect(page.getByText('No shopping list items yet.')).toBeVisible()

  await page.getByLabel('Product', { exact: true }).selectOption(productId)
  await page.getByRole('button', { name: 'Add to list' }).click()
  const needed = page.getByRole('region', { name: 'Needed items' })
  await expect(needed.getByRole('listitem')).toHaveCount(1)
  await expect(needed).toContainText('Milk')

  await page.getByLabel('Product', { exact: true }).selectOption(productId)
  await page.getByRole('button', { name: 'Add to list' }).click()
  await expect(needed.getByRole('listitem')).toHaveCount(1)
})

test('reconciles an unknown add result without retrying the mutation', async ({ page }) => {
  await authenticatedFamily(page)
  let listReads = 0
  let postCount = 0
  await page.route('**/families/me/shopping-list/suggestions', (route) => route.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list', (route) => {
    listReads += 1
    return route.fulfill({ json: listReads > 1 ? [shoppingItem()] : [] })
  })
  await page.route('**/families/me/shopping-list/items', async (route) => {
    if (route.request().method() !== 'POST') return route.fallback()
    postCount += 1
    return route.fulfill({ status: 500 })
  })

  await page.goto('/')
  await openShopping(page)
  await page.getByLabel('Product', { exact: true }).selectOption(productId)
  await page.getByRole('button', { name: 'Add to list' }).click()
  await expect(page.getByText('Outcome unknown.')).toBeVisible()
  await expect(page.getByRole('region', { name: 'Needed items' })).toContainText('Milk')
  expect(postCount).toBe(1)
  expect(listReads).toBe(2)
})
