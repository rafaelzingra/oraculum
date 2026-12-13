import { expect, test, type Page } from '@playwright/test'
import { openShopping } from './helpers'

const productId = 'a4044342-d9f1-4291-b839-5aa9a476d103'
const itemId = 'b4044342-d9f1-4291-b839-5aa9a476d103'
const product = { id: productId, name: 'Milk', category: 'dairy_eggs_deli', unit: 'litro' }
type ListItem = typeof product & { id: string; productId: string; status: 'necessary' | 'completed'; fixed: boolean }

async function authenticatedFamily(page: Page) {
  await page.route('**/actuator/health', (route) => route.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (route) => route.fulfill({ json: { id: 'user-1', email: 'person@example.com' } }))
  await page.route('**/families/me', (route) => route.fulfill({ json: { id: 'family-1', name: 'Family' } }))
  await page.route('**/families/me/members', (route) => route.fulfill({ json: [] }))
  await page.route('**/families/me/products', (route) => route.fulfill({ json: [product] }))
}

test('changes status in both directions and removes only the list item', async ({ page }) => {
  let item: ListItem | null = { ...product, id: itemId, productId, status: 'necessary', fixed: false }
  await authenticatedFamily(page)
  await page.route('**/families/me/shopping-list/suggestions', (route) => route.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list', (route) => route.fulfill({ json: item ? [item] : [] }))
  await page.route('**/families/me/shopping-list/items/*/status', async (route) => {
    if (!item) throw new Error('Expected the list item to exist before changing status.')
    const status = route.request().postDataJSON().status
    if (status !== 'necessary' && status !== 'completed') throw new Error('Unexpected shopping list status.')
    item = { ...item, status }
    return route.fulfill({ json: item })
  })
  await page.route('**/families/me/shopping-list/items/*', async (route) => {
    if (route.request().method() !== 'DELETE') return route.fallback()
    item = null
    return route.fulfill({ json: { id: itemId, deleted: true } })
  })

  await page.goto('/')
  await openShopping(page)
  const needed = page.getByRole('region', { name: 'Needed items' })
  await expect(needed.getByRole('listitem')).toHaveCount(1)
  await page.getByRole('button', { name: 'Complete Milk' }).click()
  const completed = page.getByRole('region', { name: 'Completed items' })
  await expect(completed.getByRole('listitem')).toHaveCount(1)
  await page.getByRole('button', { name: 'Mark necessary Milk' }).click()
  await expect(needed.getByRole('listitem')).toHaveCount(1)
  await page.getByRole('button', { name: 'Remove Milk from shopping list' }).click()
  await expect(page.getByText('No shopping list items yet.')).toBeVisible()
})

test('reconciles an unknown status result without retrying the mutation', async ({ page }) => {
  let currentStatus: 'necessary' | 'completed' = 'necessary'
  let listReads = 0
  let statusUpdates = 0
  await authenticatedFamily(page)
  await page.route('**/families/me/shopping-list/suggestions', (route) => route.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list', (route) => {
    listReads += 1
    return route.fulfill({ json: [{ ...product, id: itemId, productId, status: currentStatus, fixed: false }] })
  })
  await page.route('**/families/me/shopping-list/items/*/status', async (route) => {
    statusUpdates += 1
    currentStatus = 'completed'
    return route.fulfill({ status: 500 })
  })

  await page.goto('/')
  await openShopping(page)
  await page.getByRole('button', { name: 'Complete Milk' }).click()
  await expect(page.getByText('Outcome unknown.')).toBeVisible()
  await expect(page.getByRole('region', { name: 'Completed items' })).toContainText('Milk')
  expect(statusUpdates).toBe(1)
  expect(listReads).toBe(2)
})
