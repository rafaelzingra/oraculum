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

test('marks and unmarks an item as fixed in the item menu with 44 px targets', async ({ page }) => {
  let fixed = false
  await authenticatedFamily(page)
  await page.route('**/families/me/shopping-list/suggestions', (route) => route.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list', (route) => route.fulfill({ json: [listItem(fixed)] }))
  await page.route('**/families/me/shopping-list/items/*/fixed', (route) => {
    fixed = route.request().postDataJSON().fixed
    return route.fulfill({ json: listItem(fixed) })
  })
  await page.goto('/')
  await openShopping(page, 'Shopping list')
  const needed = page.getByRole('region', { name: 'Needed items' })
  const name = needed.getByRole('button', { name: 'Milk', exact: true })
  await name.click()
  const mark = page.getByRole('button', { name: 'Mark as fixed Milk' })
  await expect(mark).toHaveAttribute('aria-pressed', 'false')
  const box = await mark.boundingBox()
  expect(box!.height).toBeGreaterThanOrEqual(44)
  await mark.click()
  // Item fixo não tem sinal na linha: a marca só aparece no menu.
  await expect(needed.getByText('Fixed', { exact: true })).toHaveCount(0)
  await noHorizontalScroll(page)
  await name.click()
  const unmark = page.getByRole('button', { name: 'Remove fixed mark from Milk' })
  await expect(unmark).toHaveAttribute('aria-pressed', 'true')
  await unmark.click()
  await name.click()
  await expect(mark).toHaveAttribute('aria-pressed', 'false')
})

const breadId = 'c4044342-d9f1-4291-b839-5aa9a476d103'
const bread = { id: breadId, productId: 'd4044342-d9f1-4291-b839-5aa9a476d103', name: 'Bread', category: 'bakery',
  unit: 'unidade', status: 'completed', fixed: false }

test('finishes shopping without a purchase after confirming, keeping only fixed items', async ({ page }) => {
  let finishes = 0
  await authenticatedFamily(page)
  await page.route('**/families/me/shopping-list/suggestions', (route) => route.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list', (route) =>
    route.fulfill({ json: finishes > 0 ? [listItem(true)] : [{ ...listItem(true), status: 'completed' }, bread] }))
  await page.route('**/families/me/shopping-list/finish', (route) => {
    finishes += 1
    return route.fulfill({ json: [listItem(true)] })
  })
  await page.goto('/')
  await openShopping(page, 'Shopping list')
  await page.getByRole('button', { name: /^Completed \(/ }).click()
  await expect(page.getByText('Bread')).toBeVisible()
  const finish = page.getByRole('button', { name: 'Finish shopping' })
  expect((await finish.boundingBox())!.height).toBeGreaterThanOrEqual(44)

  await finish.click()
  await expect(page.getByText('Finish shopping? Items not marked as fixed leave the list')).toBeVisible()
  await page.getByRole('button', { name: 'Keep shopping' }).click()
  expect(finishes).toBe(0)
  await expect(page.getByText('Bread')).toBeVisible()

  await page.getByRole('button', { name: 'Finish shopping' }).click()
  const confirm = page.getByRole('button', { name: 'Finish', exact: true })
  expect((await confirm.boundingBox())!.height).toBeGreaterThanOrEqual(44)
  await noHorizontalScroll(page)
  await confirm.click()
  await expect(page.getByText('Shopping finished. Fixed items are needed again.')).toBeVisible()
  await expect(page.getByText('Bread')).toHaveCount(0)
  const needed = page.getByRole('region', { name: 'Needed items' })
  await expect(needed.getByText('Milk')).toBeVisible()
  await needed.getByRole('button', { name: 'Milk', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Remove fixed mark from Milk' })).toHaveAttribute('aria-pressed', 'true')
  expect(finishes).toBe(1)
})
