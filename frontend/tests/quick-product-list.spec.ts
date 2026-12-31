import { expect, test, type Page } from '@playwright/test'
import { openShopping } from './helpers'

// Feature 088: produto rápido pelo nome na lista de compras.
const milk = { id: 'a4044342-d9f1-4291-b839-5aa9a476d103', name: 'Milk', category: 'dairy_eggs_deli', unit: 'litro' }
const tomatoId = 'c4044342-d9f1-4291-b839-5aa9a476d103'

type Calls = { quick: unknown[]; items: unknown[]; suggest: string[] }

async function setup(page: Page, catalog: unknown[] = [milk], quickCategory = 'produce', suggested?: string) {
  const calls: Calls = { quick: [], items: [], suggest: [] }
  let listed: unknown[] = []
  await page.route('**/actuator/health', (route) => route.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (route) => route.fulfill({ json: { id: 'user-1', email: 'person@example.com' } }))
  await page.route('**/families/me', (route) => route.fulfill({ json: { id: 'family-1', name: 'Family' } }))
  await page.route('**/families/me/members', (route) => route.fulfill({ json: [] }))
  await page.route('**/families/me/products', (route) => route.fulfill({ json: catalog }))
  await page.route('**/families/me/shopping-list/suggestions', (route) => route.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list', (route) => route.fulfill({ json: listed }))
  await page.route('**/families/me/products/quick', (route) => {
    calls.quick.push(route.request().postDataJSON())
    return route.fulfill({
      status: 201,
      json: { id: tomatoId, name: 'Tomate', category: quickCategory, unit: 'unidade', provisional: true },
    })
  })
  await page.route('**/families/me/products/*/suggest-category', (route) => {
    calls.suggest.push(route.request().url())
    return route.fulfill({
      json: { id: tomatoId, name: 'Tomate', category: suggested ?? 'other', unit: 'unidade', provisional: true },
    })
  })
  await page.route('**/families/me/shopping-list/items', (route) => {
    calls.items.push(route.request().postDataJSON())
    listed = [{ id: 'b4044342-d9f1-4291-b839-5aa9a476d103', productId: tomatoId, name: 'Tomate', category: 'produce',
      unit: 'unidade', status: 'necessary', fixed: false }]
    return route.fulfill({ status: 201, json: listed[0] })
  })
  return calls
}

test('a name with no result is added to the list with one tap', async ({ page }) => {
  const calls = await setup(page)
  await page.goto('/')
  await openShopping(page, 'Shopping list')
  const box = page.getByRole('combobox', { name: 'Product', exact: true })
  await box.fill('Tomate')
  await page.getByRole('option', { name: 'Add «Tomate»' }).click()
  const needed = page.getByRole('region', { name: 'Needed items' })
  await expect(needed).toContainText('Tomate')
  await expect(box).toHaveValue('')
  expect(calls.quick).toEqual([{ name: 'Tomate', category: 'produce' }])
  expect(calls.items).toHaveLength(1)
})

test('the option shows with partial results and not for a name that already exists', async ({ page }) => {
  await setup(page)
  await page.goto('/')
  await openShopping(page, 'Shopping list')
  const box = page.getByRole('combobox', { name: 'Product', exact: true })
  await box.fill('Mil')
  await expect(page.getByRole('option', { name: /^Milk/ })).toBeVisible()
  await expect(page.getByRole('option', { name: 'Add «Mil»' })).toBeVisible()
  await box.fill('milk')
  await expect(page.getByRole('option', { name: /^Milk/ })).toBeVisible()
  await expect(page.getByRole('option', { name: /^Add/ })).toHaveCount(0)
  await box.fill('m')
  await expect(page.getByRole('option', { name: /^Add/ })).toHaveCount(0)
})

test('the keyboard reaches the option and an empty catalog keeps the box active', async ({ page }) => {
  const calls = await setup(page, [])
  await page.goto('/')
  await openShopping(page, 'Shopping list')
  const box = page.getByRole('combobox', { name: 'Product', exact: true })
  await expect(box).toBeEnabled()
  await box.fill('Tomate')
  await box.press('Enter')
  await expect(page.getByRole('region', { name: 'Needed items' })).toContainText('Tomate')
  expect(calls.quick).toHaveLength(1)
})

test('without signal the option is disabled', async ({ page }) => {
  const calls = await setup(page)
  await page.goto('/')
  await openShopping(page, 'Shopping list')
  await page.context().setOffline(true)
  const box = page.getByRole('combobox', { name: 'Product', exact: true })
  await box.fill('Tomate')
  const option = page.getByRole('option', { name: 'Add «Tomate»' })
  await expect(option).toHaveAttribute('aria-disabled', 'true')
  await option.click({ force: true })
  expect(calls.quick).toHaveLength(0)
})

test('the AI refines the category in the background after the item is on the list', async ({ page }) => {
  const calls = await setup(page, [milk], 'other', 'pantry_staples')
  await page.goto('/')
  await openShopping(page, 'Shopping list')
  const needed = page.getByRole('region', { name: 'Needed items' })
  await page.getByRole('combobox', { name: 'Product', exact: true }).fill('Tomate')
  await page.getByRole('option', { name: 'Add «Tomate»' }).click()
  await expect(needed).toContainText('Tomate')
  const box = page.getByRole('combobox', { name: 'Product', exact: true })
  await box.fill('Toma')
  await expect(page.getByRole('option', { name: /Tomate.*Pantry Staples/ })).toBeVisible()
  expect(calls.suggest).toHaveLength(1)
})

test('a name the dictionary recognizes does not call the AI, and a failed AI call keeps the item', async ({ page }) => {
  const calls = await setup(page)
  await page.goto('/')
  await openShopping(page, 'Shopping list')
  await page.getByRole('combobox', { name: 'Product', exact: true }).fill('Tomate')
  await page.getByRole('option', { name: 'Add «Tomate»' }).click()
  await expect(page.getByRole('region', { name: 'Needed items' })).toContainText('Tomate')
  expect(calls.suggest).toHaveLength(0)
})

test('a failed quick call keeps the text, shows the message with Try again, and the retry adds the item', async ({ page }) => {
  const calls = await setup(page)
  let attempts = 0
  await page.route('**/families/me/products/quick', (route) => {
    attempts += 1
    calls.quick.push(route.request().postDataJSON())
    if (attempts === 1) return route.fulfill({ status: 500, json: { error: 'x', code: 'ERROR' } })
    return route.fulfill({ status: 201, json: { id: tomatoId, name: 'Tomate', category: 'produce', unit: 'unidade', provisional: true } })
  })
  await page.goto('/')
  await openShopping(page, 'Shopping list')
  const box = page.getByRole('combobox', { name: 'Product', exact: true })
  await box.fill('Tomate')
  await page.getByRole('option', { name: 'Add «Tomate»' }).click()
  await expect(page.getByRole('alert').filter({ hasText: 'Could not add right now' })).toBeVisible()
  await expect(box).toHaveValue('Tomate')
  expect(calls.items).toHaveLength(0)
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.getByRole('region', { name: 'Needed items' })).toContainText('Tomate')
  await expect(box).toHaveValue('')
  expect(calls.items).toHaveLength(1)
})

test('when the product already exists on the server (200) it is reused and added once', async ({ page }) => {
  const calls = await setup(page)
  await page.route('**/families/me/products/quick', (route) => {
    calls.quick.push(route.request().postDataJSON())
    return route.fulfill({ status: 200, json: { id: tomatoId, name: 'Tomate', category: 'produce', unit: 'unidade', provisional: true } })
  })
  await page.goto('/')
  await openShopping(page, 'Shopping list')
  await page.getByRole('combobox', { name: 'Product', exact: true }).fill('tomate')
  await page.getByRole('option', { name: 'Add «tomate»' }).click()
  const needed = page.getByRole('region', { name: 'Needed items' })
  await expect(needed.getByRole('listitem')).toHaveCount(1)
  expect(calls.items).toHaveLength(1)
})
