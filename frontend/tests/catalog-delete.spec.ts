import { expect, test, type Page, type Route } from '@playwright/test'
import { openProducts, openShopping, openProductCard } from './helpers'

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

const productItem = (page: Page, name: string) => page.locator('#products').getByRole('listitem').filter({ hasText: name })

test.describe('US4 — delete products and stores', () => {
  test('"Keep" does nothing and confirming deletes the product everywhere on the screen', async ({ page }) => {
    const state = await setup(page)
    await openProducts(page)
    await openProductCard(page, 'Milk, Dairy, Eggs & Deli, litro')
    await page.getByRole('button', { name: `Delete Milk, Dairy, Eggs & Deli, litro` }).click()
    await expect(page.getByRole('dialog', { name: 'Actions for Milk' })).toContainText('Delete Milk?')
    await page.getByRole('button', { name: `Keep Milk, Dairy, Eggs & Deli, litro` }).click()
    await expect(page.getByRole('button', { name: `Delete Milk, Dairy, Eggs & Deli, litro` })).toBeVisible()
    expect(state.productDeletes).toBe(0)

    await page.getByRole('button', { name: `Delete Milk, Dairy, Eggs & Deli, litro` }).click()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    await page.getByRole('button', { name: `Confirm delete Milk, Dairy, Eggs & Deli, litro` }).click()
    await expect(page.getByText('Product deleted.')).toBeVisible()
    await expect(productItem(page, 'Milk')).toHaveCount(0)
    await openShopping(page, 'Shopping list')
    await page.getByRole('combobox', { name: 'Product', exact: true }).fill('Milk')
    await expect(page.getByRole('option').filter({ hasText: 'Milk' })).toHaveCount(0)
    expect(state.productDeletes).toBe(1)
  })
})
