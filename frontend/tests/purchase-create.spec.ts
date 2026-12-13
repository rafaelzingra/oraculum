import { expect, test, type Page } from '@playwright/test'
import { openShopping, withSummary } from './helpers'

const storeId = '00000000-0000-4000-8000-000000000001'
const productId = '00000000-0000-4000-8000-000000000002'
const purchaseId = '00000000-0000-4000-8000-000000000003'
const product = { id: productId, name: 'Milk', category: 'pantry_staples', unit: 'litro' }
const store = { id: storeId, name: 'Market' }

async function setup(page: Page) {
  await page.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (r) => r.fulfill({ json: { id: 'user', email: 'person@example.com' } }))
  await page.route('**/families/me', (r) => r.fulfill({ json: { id: 'family', name: 'Family' } }))
  await page.route('**/families/me/members', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/products', (r) => r.fulfill({ json: [product] }))
  await page.route('**/families/me/stores', (r) => r.fulfill({ json: [store] }))
  await page.route('**/families/me/shopping-list/suggestions', (route) => route.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list', (r) => r.fulfill({ json: [] }))
}

async function fillPurchase(page: Page) {
  await page.getByLabel('Purchase date').fill('2026-01-01')
  await page.getByLabel('Purchase store').selectOption(storeId)
  await page.getByLabel('Purchase product 1').selectOption(productId)
  await page.getByLabel('Quantity 1').fill('1,5')
  await page.getByLabel('Unit price 1').fill('2,50')
}

test('registers a purchase and cancels without sending', async ({ page }) => {
  await setup(page)
  let writes = 0
  await page.route('**/families/me/purchases', (route) => {
    if (route.request().method() === 'GET') return route.fulfill({ json: [] })
    writes++
    expect(route.request().postDataJSON()).toEqual({
      date: '2026-01-01', storeId, items: [{ productId, quantity: '1.5', unitPrice: '2.50' }],
    })
    return route.fulfill({ status: 201, json: withSummary({
      id: purchaseId, date: '2026-01-01', store,
      items: [{ product, quantity: '1.500', unitPrice: '2.50' }],
    }) })
  })
  await page.goto('/')
  await openShopping(page)
  await fillPurchase(page)
  await page.getByRole('button', { name: 'Register purchase' }).click()
  await expect(page.getByText('Purchase registered.')).toBeVisible()
  await expect(page.getByText(purchaseId)).toBeVisible()
  await fillPurchase(page)
  await page.getByRole('button', { name: 'Cancel purchase' }).click()
  expect(writes).toBe(1)
})

test('recovers unknown outcomes without resubmitting and warns of duplicate', async ({ page }) => {
  await setup(page)
  let reads = 0
  let writes = 0
  await page.route('**/families/me/purchases', (route) => {
    if (route.request().method() === 'GET') return ++reads === 1 ? route.fulfill({ json: [] }) : route.fulfill({ status: 500 })
    writes++
    return route.abort('failed')
  })
  await page.goto('/')
  await openShopping(page)
  await fillPurchase(page)
  await page.getByRole('button', { name: 'Register purchase' }).click()
  await expect(page.getByText('Current state is unknown.', { exact: true })).toBeVisible()
  await expect(page.getByText(/another submission may create an additional purchase/i)).toBeVisible()
  expect(writes).toBe(1)
  expect(reads).toBe(2)
})

test('distinguishes confirmed rejection and session expiry during recovery', async ({ page }) => {
  await setup(page)
  let writes = 0
  let reads = 0
  await page.route('**/families/me/purchases', (route) => {
    if (route.request().method() === 'GET') return ++reads === 1 ? route.fulfill({ json: [] }) : route.fulfill({ status: 401 })
    writes++
    return writes === 1
      ? route.fulfill({ status: 400, json: { code: 'MUTATION_REJECTED', error: 'Invalid purchase.' } })
      : route.fulfill({ status: 500 })
  })
  await page.goto('/')
  await openShopping(page)
  await fillPurchase(page)
  await page.getByRole('button', { name: 'Register purchase' }).click()
  await expect(page.getByText('Purchase was not created. Invalid purchase.')).toBeVisible()
  await page.getByRole('button', { name: 'Register purchase' }).click()
  await expect(page.getByText('Current state is unknown. Please sign in again.')).toBeVisible()
  expect(writes).toBe(2)
})

test('prevents a second submission until recovery completes', async ({ page }) => {
  await setup(page)
  let release: () => void = () => {}
  const delayed = new Promise<void>((resolve) => { release = resolve })
  let writes = 0
  let reads = 0
  await page.route('**/families/me/purchases', async (route) => {
    if (route.request().method() === 'POST') {
      writes++
      return route.fulfill({ status: 500 })
    }
    if (++reads === 2) await delayed
    return route.fulfill({ json: [] })
  })
  try {
    await page.goto('/')
    await openShopping(page)
    await fillPurchase(page)
    await page.getByRole('button', { name: 'Register purchase' }).click()
    await expect.poll(() => reads).toBe(2)
    await expect(page.getByRole('button', { name: 'Register purchase' })).toBeDisabled()
    expect(writes).toBe(1)
    release()
    await expect(page.getByRole('button', { name: 'Register purchase' })).toBeEnabled()
    await expect(page.getByText(/another submission may create an additional purchase/i)).toBeVisible()
  } finally {
    release()
  }
})

test('supports separate selections for homonyms and repeated items', async ({ page }) => {
  await setup(page)
  const otherProduct = { ...product, id: '00000000-0000-4000-8000-000000000004' }
  const otherStore = { ...store, id: '00000000-0000-4000-8000-000000000005' }
  await page.route('**/families/me/products', (r) => r.fulfill({ json: [product, otherProduct] }))
  await page.route('**/families/me/stores', (r) => r.fulfill({ json: [store, otherStore] }))
  await page.route('**/families/me/purchases', (r) => r.fulfill({ json: [] }))
  await page.goto('/')
  await openShopping(page)
  await expect(page.getByLabel('Purchase store').locator('option', { hasText: otherStore.id })).toHaveCount(1)
  await expect(page.getByLabel('Purchase product 1').locator('option', { hasText: otherProduct.id })).toHaveCount(1)
  await page.getByRole('button', { name: 'Add item', exact: true }).click()
  await page.getByLabel('Purchase product 1').selectOption(productId)
  await page.getByLabel('Purchase product 2').selectOption(productId)
  await expect(page.getByLabel('Purchase product 2')).toHaveValue(productId)
})

test('reports missing dependencies separately from unavailable dependencies', async ({ page }) => {
  await setup(page)
  await page.route('**/families/me/stores', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/purchases', (r) => r.fulfill({ json: [] }))
  await page.goto('/')
  await openShopping(page)
  await expect(page.getByText('Add a store before registering a purchase.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Register purchase' })).toBeDisabled()
  await page.route('**/families/me/stores', (r) => r.fulfill({ status: 500 }))
  await page.reload()
  await expect(page.getByText('Could not load stores.')).toBeVisible()
  await expect(page.getByText('Add a store before registering a purchase.')).toHaveCount(0)
})

test('shares the catalog load and updates purchase choices after product creation', async ({ page }) => {
  await setup(page)
  let reads = 0
  await page.route('**/families/me/products', (route) => {
    if (route.request().method() === 'GET') {
      reads++
      return route.fulfill({ json: [] })
    }
    return route.fulfill({ status: 201, json: product })
  })
  await page.route('**/families/me/purchases', (r) => r.fulfill({ json: [] }))
  await page.goto('/')
  await openShopping(page)
  await expect(page.getByText('Add a product before registering a purchase.')).toBeVisible()
  await page.getByLabel('Product name', { exact: true }).fill(product.name)
  await page.getByLabel('Product category').selectOption(product.category)
  await page.getByLabel('Product unit').selectOption(product.unit)
  await page.getByRole('button', { name: 'Add product' }).click()
  await expect(page.getByLabel('Purchase product 1').locator(`option[value="${productId}"]`)).toHaveCount(1)
  expect(reads).toBe(1)
})

test('blocks purchase after an unavailable catalog without reporting it as empty', async ({ page }) => {
  await setup(page)
  await page.route('**/families/me/products', (r) => r.fulfill({ status: 500 }))
  await page.route('**/families/me/purchases', (r) => r.fulfill({ json: [] }))
  await page.goto('/')
  await openShopping(page)
  await expect(page.getByText('Purchase product selection unavailable. See Products for details.')).toBeVisible()
  await expect(page.getByText('Add a product before registering a purchase.')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Register purchase' })).toBeDisabled()
})

test('distinguishes catalog access denial from an expired session', async ({ page }) => {
  await setup(page)
  await page.route('**/families/me/products', (r) => r.fulfill({ status: 403 }))
  await page.route('**/families/me/purchases', (r) => r.fulfill({ json: [] }))
  await page.goto('/')
  await openShopping(page)
  await expect(page.getByText('Could not load products. Access unavailable.')).toBeVisible()
  await expect(page.getByText('Purchase product selection unavailable. See Products for details.')).toBeVisible()
  await expect(page.getByText('Please sign in again.', { exact: true })).toHaveCount(0)
})

test('does not confirm a response using invalid decimal transport syntax', async ({ page }) => {
  await setup(page)
  let reads = 0
  await page.route('**/families/me/purchases', (route) => {
    if (route.request().method() === 'GET') {
      reads++
      return route.fulfill({ json: [] })
    }
    return route.fulfill({ status: 201, json: withSummary({
      id: purchaseId, date: '2026-01-01', store,
      items: [{ product, quantity: '1,5', unitPrice: '2.50' }],
    }) })
  })
  await page.goto('/')
  await openShopping(page)
  await fillPurchase(page)
  await page.getByRole('button', { name: 'Register purchase' }).click()
  await expect(page.getByText('Outcome unknown.', { exact: true })).toBeVisible()
  await expect(page.getByText('Purchase registered.')).toHaveCount(0)
  expect(reads).toBe(2)
})
