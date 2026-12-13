import { expect, test, type Page, type Route } from '@playwright/test'
import { openMarkets, openShopping, withSummary } from './helpers'

const milk = { id: '00000000-0000-4000-8000-000000000021', name: 'Milk', category: 'other', unit: 'litro' }
const rice = { id: '00000000-0000-4000-8000-000000000022', name: 'Rice', category: 'pantry_staples', unit: 'quilograma' }
const market = { id: '00000000-0000-4000-8000-000000000031', name: 'Marked', }
const purchase = withSummary({ id: '00000000-0000-4000-8000-000000000041', date: '2026-12-10', store: market,
  items: [{ product: rice, quantity: '1.000', unitPrice: '5.00' }] })

type Options = { putProduct?: (route: Route) => Promise<void>; putStore?: (route: Route) => Promise<void> }

async function setup(page: Page, options: Options = {}) {
  const state = { products: [milk, rice], stores: [market], productPuts: [] as unknown[], storePuts: [] as unknown[], productGets: 0, storeGets: 0 }
  await page.setViewportSize({ width: 360, height: 740 })
  await page.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (r) => r.fulfill({ json: { id: 'user', email: 'person@example.com' } }))
  await page.route('**/families/me', (r) => r.fulfill({ json: { id: 'family', name: 'Family' } }))
  await page.route('**/families/me/members', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/purchases', (r) => r.fulfill({ json: [purchase] }))
  await page.route('**/families/me/products', (r) => {
    state.productGets++
    return r.fulfill({ json: state.products })
  })
  await page.route('**/families/me/stores', (r) => {
    state.storeGets++
    return r.fulfill({ json: state.stores })
  })
  await page.route('**/families/me/products/*', (r) => {
    const body = r.request().postDataJSON()
    state.productPuts.push(body)
    if (options.putProduct) return options.putProduct(r)
    const id = r.request().url().split('/').pop()
    state.products = state.products.map((item) => item.id === id ? { id, ...body } : item)
    return r.fulfill({ json: { id, ...body } })
  })
  await page.route('**/families/me/stores/*', (r) => {
    const body = r.request().postDataJSON()
    state.storePuts.push(body)
    if (options.putStore) return options.putStore(r)
    return r.fulfill({ json: { id: r.request().url().split('/').pop(), ...body } })
  })
  await page.goto('/')
  return state
}

const productItem = (page: Page, name: string) => page.locator('#products').getByRole('listitem').filter({ hasText: name })
const noHorizontalScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)

test.describe('US1 — fix a product', () => {
  test('edits name, category and unit, and cancel keeps the product', async ({ page }) => {
    const state = await setup(page)
    await openShopping(page)
    await page.getByRole('button', { name: `Edit Milk ${milk.id}` }).click()
    await expect(page.getByLabel('Edit product name')).toHaveValue('Milk')
    await expect(page.getByLabel('Edit product category')).toHaveValue('other')
    await expect(page.getByLabel('Edit product unit')).toHaveValue('litro')
    await page.getByLabel('Edit product name').fill('Changed')
    await page.getByRole('button', { name: 'Cancel product changes' }).click()
    await expect(productItem(page, 'Milk')).toContainText('Other — litro')
    expect(state.productPuts).toHaveLength(0)

    await page.getByRole('button', { name: `Edit Milk ${milk.id}` }).click()
    await page.getByLabel('Edit product name').fill('  Whole milk ')
    await page.getByLabel('Edit product category').selectOption({ label: 'Dairy, Eggs & Deli' })
    await page.getByLabel('Edit product unit').selectOption('mililitro')
    expect(await noHorizontalScroll(page)).toBe(true)
    await page.getByRole('button', { name: 'Save product changes' }).click()
    await expect(page.getByText('Product updated.')).toBeVisible()
    await expect(productItem(page, 'Whole milk')).toContainText('Dairy, Eggs & Deli — mililitro')
    expect(state.productPuts).toEqual([{ name: 'Whole milk', category: 'dairy_eggs_deli', unit: 'mililitro' }])
    await expect(page.getByLabel('Product', { exact: true }).locator('option', { hasText: 'Whole milk' })).toHaveCount(1)
  })

  test('validates the name without sending', async ({ page }) => {
    const state = await setup(page)
    await openShopping(page)
    await page.getByRole('button', { name: `Edit Milk ${milk.id}` }).click()
    await page.getByLabel('Edit product name').fill('M')
    await page.getByRole('button', { name: 'Save product changes' }).click()
    await expect(page.getByText('Product name must contain 2 to 50 characters.')).toBeVisible()
    expect(state.productPuts).toHaveLength(0)
  })

  test('explains why the unit cannot change', async ({ page }) => {
    await setup(page, {
      putProduct: (r) => r.fulfill({ status: 409, json: { error: 'Unidade em uso.', code: 'UNIT_IN_USE' } }),
    })
    await openShopping(page)
    await page.getByRole('button', { name: `Edit Milk ${milk.id}` }).click()
    await page.getByLabel('Edit product unit').selectOption('mililitro')
    await page.getByRole('button', { name: 'Save product changes' }).click()
    await expect(page.getByText('The unit cannot change while the product has pantry entries.')).toBeVisible()
    await expect(page.getByLabel('Edit product unit')).toHaveValue('mililitro')
  })

  test('a product deleted meanwhile is reported and the list reloads', async ({ page }) => {
    const state = await setup(page, {
      putProduct: (r) => {
        state.products = [rice]
        return r.fulfill({ status: 404, json: { error: 'Produto não encontrado.', code: 'NOT_FOUND' } })
      },
    })
    await openShopping(page)
    const gets = state.productGets
    await page.getByRole('button', { name: `Edit Milk ${milk.id}` }).click()
    await page.getByRole('button', { name: 'Save product changes' }).click()
    await expect(page.getByText('This product no longer exists.')).toBeVisible()
    await expect(productItem(page, 'Milk')).toHaveCount(0)
    expect(state.productGets).toBe(gets + 1)
  })

  test('a lost response is not reported as saved and is not repeated', async ({ page }) => {
    const state = await setup(page, { putProduct: (r) => r.abort() })
    await openShopping(page)
    await page.getByRole('button', { name: `Edit Milk ${milk.id}` }).click()
    await page.getByLabel('Edit product name').fill('Whole milk')
    await page.getByRole('button', { name: 'Save product changes' }).click()
    await expect(page.getByText('Outcome unknown.', { exact: true })).toBeVisible()
    await expect(page.getByText('Product updated.')).toHaveCount(0)
    expect(state.productPuts).toHaveLength(1)
  })
})

test.describe('US3 — fix a store', () => {
  test('edits the name, also in the purchase history, and cancel keeps it', async ({ page }) => {
    const state = await setup(page)
    await openMarkets(page)
    await page.getByRole('button', { name: `Edit Marked ${market.id}` }).click()
    await page.getByLabel('Edit store name').fill('Other')
    await page.getByRole('button', { name: 'Cancel store changes' }).click()
    await expect(page.getByRole('heading', { name: 'Marked', level: 3 })).toBeVisible()

    await page.getByRole('button', { name: `Edit Marked ${market.id}` }).click()
    await page.getByLabel('Edit store name').fill(' Market ')
    await page.getByRole('button', { name: 'Save store changes' }).click()
    await expect(page.getByText('Store updated.')).toBeVisible()
    expect(state.storePuts).toEqual([{ name: 'Market' }])
    await expect(page.getByRole('heading', { name: 'Market', level: 3 })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Marked', level: 3 })).toHaveCount(0)
    expect(await noHorizontalScroll(page)).toBe(true)
  })

  test('validates the name and reports a store deleted meanwhile', async ({ page }) => {
    const state = await setup(page, {
      putStore: (r) => {
        state.stores = []
        return r.fulfill({ status: 404, json: { error: 'Não encontrado.', code: 'NOT_FOUND' } })
      },
    })
    await openMarkets(page)
    await page.getByRole('button', { name: `Edit Marked ${market.id}` }).click()
    await page.getByLabel('Edit store name').fill('M')
    await page.getByRole('button', { name: 'Save store changes' }).click()
    await expect(page.getByText('Store name must contain 2 to 50 characters.')).toBeVisible()
    expect(state.storePuts).toHaveLength(0)
    await page.getByLabel('Edit store name').fill('Market')
    await page.getByRole('button', { name: 'Save store changes' }).click()
    await expect(page.getByText('This store no longer exists.')).toBeVisible()
    await expect(page.getByText('No stores yet.')).toBeVisible()
  })
})
