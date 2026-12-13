import { expect, test, type Page } from '@playwright/test'
import { openShopping } from './helpers'

test.use({ viewport: { width: 360, height: 740 } })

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

function listItem(fixed: boolean) {
  return { ...product, id: itemId, productId, status: 'necessary', fixed }
}

async function noHorizontalScroll(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
}

test('marks and unmarks an item as fixed with a badge and 44 px targets', async ({ page }) => {
  let fixed = false
  await authenticatedFamily(page)
  await page.route('**/families/me/shopping-list', (route) => route.fulfill({ json: [listItem(fixed)] }))
  await page.route('**/families/me/shopping-list/items/*/fixed', (route) => {
    fixed = route.request().postDataJSON().fixed
    return route.fulfill({ json: listItem(fixed) })
  })
  await page.goto('/')
  await openShopping(page)
  const needed = page.getByRole('region', { name: 'Needed items' })
  await expect(needed.getByText('Fixed', { exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'More actions for Milk' }).click()
  const mark = page.getByRole('button', { name: 'Mark as fixed Milk' })
  await expect(mark).toHaveAttribute('aria-pressed', 'false')
  const box = await mark.boundingBox()
  expect(box!.height).toBeGreaterThanOrEqual(44)
  await mark.click()
  await expect(needed.getByText('Fixed', { exact: true })).toBeVisible()
  await noHorizontalScroll(page)
  await page.getByRole('button', { name: 'More actions for Milk' }).click()
  const unmark = page.getByRole('button', { name: 'Remove fixed mark from Milk' })
  await expect(unmark).toHaveAttribute('aria-pressed', 'true')
  await unmark.click()
  await expect(needed.getByText('Fixed', { exact: true })).toHaveCount(0)
})

test('reconciles an unknown fixed result without retrying', async ({ page }) => {
  let fixed = false
  let calls = 0
  let reads = 0
  await authenticatedFamily(page)
  await page.route('**/families/me/shopping-list', (route) => {
    reads += 1
    return route.fulfill({ json: [listItem(fixed)] })
  })
  await page.route('**/families/me/shopping-list/items/*/fixed', (route) => {
    calls += 1
    fixed = true
    return route.fulfill({ status: 500 })
  })
  await page.goto('/')
  await openShopping(page)
  await page.getByRole('button', { name: 'More actions for Milk' }).click()
  await page.getByRole('button', { name: 'Mark as fixed Milk' }).click()
  await expect(page.getByText('Outcome unknown.')).toBeVisible()
  await expect(page.getByRole('region', { name: 'Needed items' }).getByText('Fixed', { exact: true })).toBeVisible()
  expect(calls).toBe(1)
  expect(reads).toBe(2)
})

test('keeps the item unfixed when the change is rejected', async ({ page }) => {
  await authenticatedFamily(page)
  await page.route('**/families/me/shopping-list', (route) => route.fulfill({ json: [listItem(false)] }))
  await page.route('**/families/me/shopping-list/items/*/fixed', (route) =>
    route.fulfill({ status: 409, json: { error: 'Item da lista não encontrado.', code: 'MUTATION_REJECTED' } }))
  await page.goto('/')
  await openShopping(page)
  await page.getByRole('button', { name: 'More actions for Milk' }).click()
  await page.getByRole('button', { name: 'Mark as fixed Milk' }).click()
  await expect(page.getByRole('region', { name: 'Needed items' }).getByText('Fixed', { exact: true })).toHaveCount(0)
  await noHorizontalScroll(page)
})
