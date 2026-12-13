import { expect, test, type Page, type Route } from '@playwright/test'
import { openMarkets, openShopping } from './helpers'

const milk = { id: '00000000-0000-4000-8000-000000000051', name: 'Milk', category: 'dairy_eggs_deli', unit: 'litro' }
const rice = { id: '00000000-0000-4000-8000-000000000052', name: 'Rice', category: 'pantry_staples', unit: 'quilograma' }
const market = { id: '00000000-0000-4000-8000-000000000061', name: 'Market' }
const corner = { id: '00000000-0000-4000-8000-000000000062', name: 'Corner shop' }

type Options = { deleteProduct?: (route: Route) => Promise<void>; deleteStore?: (route: Route) => Promise<void> }

async function setup(page: Page, options: Options = {}) {
  const state = { products: [milk, rice], stores: [market, corner], productDeletes: 0, storeDeletes: 0, productGets: 0 }
  await page.setViewportSize({ width: 360, height: 740 })
  await page.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (r) => r.fulfill({ json: { id: 'user', email: 'person@example.com' } }))
  await page.route('**/families/me', (r) => r.fulfill({ json: { id: 'family', name: 'Family' } }))
  await page.route('**/families/me/members', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list/suggestions', (route) => route.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/purchases', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/products', (r) => {
    state.productGets++
    return r.fulfill({ json: state.products })
  })
  await page.route('**/families/me/stores', (r) => r.fulfill({ json: state.stores }))
  await page.route('**/families/me/products/*', (r) => {
    expect(r.request().method()).toBe('DELETE')
    state.productDeletes++
    if (options.deleteProduct) return options.deleteProduct(r)
    const id = r.request().url().split('/').pop()
    state.products = state.products.filter((item) => item.id !== id)
    return r.fulfill({ status: 204 })
  })
  await page.route('**/families/me/stores/*', (r) => {
    expect(r.request().method()).toBe('DELETE')
    state.storeDeletes++
    if (options.deleteStore) return options.deleteStore(r)
    const id = r.request().url().split('/').pop()
    state.stores = state.stores.filter((item) => item.id !== id)
    return r.fulfill({ status: 204 })
  })
  await page.goto('/')
  return state
}

const inUse = (usage: object) => (r: Route) => r.fulfill({ status: 409, json: { error: 'Em uso.', code: 'IN_USE', usage } })
const productItem = (page: Page, name: string) => page.locator('#products').getByRole('listitem').filter({ hasText: name })

test.describe('US4 — delete products and stores', () => {
  test('"Keep" does nothing and confirming deletes the product everywhere on the screen', async ({ page }) => {
    const state = await setup(page)
    await openShopping(page)
    await page.getByRole('button', { name: `Delete Milk ${milk.id}` }).click()
    await expect(productItem(page, 'Milk')).toContainText('Delete Milk?')
    await page.getByRole('button', { name: `Keep Milk ${milk.id}` }).click()
    await expect(page.getByRole('button', { name: `Delete Milk ${milk.id}` })).toBeVisible()
    expect(state.productDeletes).toBe(0)

    await page.getByRole('button', { name: `Delete Milk ${milk.id}` }).click()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    await page.getByRole('button', { name: `Confirm delete Milk ${milk.id}` }).click()
    await expect(page.getByText('Product deleted.')).toBeVisible()
    await expect(productItem(page, 'Milk')).toHaveCount(0)
    await expect(page.getByLabel('Product', { exact: true }).locator('option', { hasText: 'Milk' })).toHaveCount(0)
    expect(state.productDeletes).toBe(1)
  })

  test('a product in use is refused saying where it is used', async ({ page }) => {
    const state = await setup(page, { deleteProduct: inUse({ purchases: 3, shoppingList: true }) })
    await openShopping(page)
    await page.getByRole('button', { name: `Delete Milk ${milk.id}` }).click()
    await page.getByRole('button', { name: `Confirm delete Milk ${milk.id}` }).click()
    await expect(productItem(page, 'Milk'))
      .toContainText('Used in 3 purchases and the shopping list. It cannot be deleted.')
    await expect(page.getByText('Product deleted.')).toHaveCount(0)
    expect(state.products).toHaveLength(2)
  })

  test('a product that no longer exists is reported and the list reloads', async ({ page }) => {
    const state = await setup(page, {
      deleteProduct: (r) => {
        state.products = [rice]
        return r.fulfill({ status: 404, json: { error: 'Não encontrado.', code: 'NOT_FOUND' } })
      },
    })
    await openShopping(page)
    await page.getByRole('button', { name: `Delete Milk ${milk.id}` }).click()
    await page.getByRole('button', { name: `Confirm delete Milk ${milk.id}` }).click()
    await expect(page.getByText('This product no longer exists.')).toBeVisible()
    await expect(productItem(page, 'Milk')).toHaveCount(0)
  })

  test('a lost response is not reported as deleted and is not repeated', async ({ page }) => {
    const state = await setup(page, { deleteProduct: (r) => r.abort() })
    await openShopping(page)
    const gets = state.productGets
    await page.getByRole('button', { name: `Delete Milk ${milk.id}` }).click()
    await page.getByRole('button', { name: `Confirm delete Milk ${milk.id}` }).click()
    await expect(page.getByText('Outcome unknown.', { exact: true })).toBeVisible()
    await expect(page.getByText('Product deleted.')).toHaveCount(0)
    expect(state.productDeletes).toBe(1)
    expect(state.productGets).toBe(gets + 1)
  })

  test('deletes an unused store and refuses one used in a purchase', async ({ page }) => {
    let used = false
    const state = await setup(page, {
      deleteStore: (r) => {
        if (r.request().url().endsWith(market.id)) {
          used = true
          return inUse({ purchases: 1 })(r)
        }
        state.stores = state.stores.filter((item) => item.id !== corner.id)
        return r.fulfill({ status: 204 })
      },
    })
    await openMarkets(page)
    await page.getByRole('button', { name: `Delete Market ${market.id}` }).click()
    await page.getByRole('button', { name: `Confirm delete Market ${market.id}` }).click()
    await expect(page.getByText('Used in 1 purchase. It cannot be deleted.')).toBeVisible()
    expect(used).toBe(true)

    await page.getByRole('button', { name: `Delete Corner shop ${corner.id}` }).click()
    await page.getByRole('button', { name: `Confirm delete Corner shop ${corner.id}` }).click()
    await expect(page.getByText('Store deleted.')).toBeVisible()
    await expect(page.getByRole('listitem').filter({ hasText: 'Corner shop' })).toHaveCount(0)
    expect(state.storeDeletes).toBe(2)
  })
})
