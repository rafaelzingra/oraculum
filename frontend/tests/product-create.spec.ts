import { expect, test, type Page, type Route } from '@playwright/test'
import { openShopping } from './helpers'

const productId = 'c4044342-d9f1-4291-b839-5aa9a476d103'

async function authenticatedFamily(page: Page) {
  await page.route('**/actuator/health', (route) => route.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (route) => route.fulfill({ json: { id: 'user-1', email: 'person@example.com' } }))
  await page.route('**/families/me', (route) => route.fulfill({ json: { id: 'family-1', name: 'Family' } }))
  await page.route('**/families/me/members', (route) => route.fulfill({ json: [] }))
}

async function fillProduct(page: Page, name = 'Milk', category = 'Dairy', unit = 'litro') {
  await page.getByLabel('Product name').fill(name)
  await page.getByLabel('Product category').fill(category)
  await page.getByLabel('Product unit').selectOption(unit)
}

test('creates a normalized product with any available unit and can cancel', async ({ page }) => {
  await authenticatedFamily(page)
  const submitted: string[] = []
  await page.route('**/families/me/products', async (route: Route) => {
    if (route.request().method() === 'GET') return route.fulfill({ json: [] })
    const body = route.request().postDataJSON()
    submitted.push(body.unit)
    expect(body.name).toBe('Green  Tea')
    expect(body.category).toBe('Hot  Drinks')
    return route.fulfill({ status: 201, json: { id: productId, ...body } })
  })
  await page.goto('/')
  await openShopping(page)
  const units = ['unidade', 'grama', 'quilograma', 'mililitro', 'litro']
  await expect(page.getByLabel('Product unit').locator('option[value]')).toHaveCount(6)
  for (const unit of units) {
    await fillProduct(page, ' \u00a0Green  Tea\ufeff ', '  Hot  Drinks  ', unit)
    await page.getByRole('button', { name: 'Add product' }).click()
    await expect(page.getByText('Product created.')).toBeVisible()
  }
  await fillProduct(page)
  await page.getByRole('button', { name: 'Cancel product' }).click()
  await expect(page.getByLabel('Product name')).toHaveValue('')
  expect(submitted).toEqual(units)
})

test('validates Unicode code points and does not send invalid input', async ({ page }) => {
  await authenticatedFamily(page)
  let submissions = 0
  await page.route('**/families/me/products', async (route) => {
    if (route.request().method() === 'GET') return route.fulfill({ json: [] })
    submissions++
    return route.fulfill({ status: 201, json: { id: productId, ...route.request().postDataJSON() } })
  })
  await page.goto('/')
  await openShopping(page)
  await fillProduct(page, '😀', 'Food', 'grama')
  await page.getByRole('button', { name: 'Add product' }).click()
  await expect(page.getByText('Product name and category must contain 2 to 50 characters.')).toBeVisible()
  await fillProduct(page, '😀'.repeat(51), 'Food', 'grama')
  await page.getByRole('button', { name: 'Add product' }).click()
  await expect(page.getByText('Product name and category must contain 2 to 50 characters.')).toBeVisible()
  await fillProduct(page, 'Name', '😀', 'grama')
  await page.getByRole('button', { name: 'Add product' }).click()
  await expect(page.getByText('Product name and category must contain 2 to 50 characters.')).toBeVisible()
  await fillProduct(page, 'Name', '😀'.repeat(51), 'grama')
  await page.getByRole('button', { name: 'Add product' }).click()
  await expect(page.getByText('Product name and category must contain 2 to 50 characters.')).toBeVisible()
  await fillProduct(page, 'Name', 'Food', '')
  await page.getByRole('button', { name: 'Add product' }).click()
  await expect(page.getByText('Select a product unit.')).toBeVisible()
  expect(submissions).toBe(0)
  await fillProduct(page, '😀😀', '😀'.repeat(50), 'grama')
  await page.getByRole('button', { name: 'Add product' }).click()
  await expect(page.getByText('Product created.')).toBeVisible()
  expect(submissions).toBe(1)
})

test('blocks a second submission while creation is pending', async ({ page }) => {
  await authenticatedFamily(page)
  let submissions = 0
  let release: () => void = () => {}
  const pending = new Promise<void>((resolve) => { release = resolve })
  await page.route('**/families/me/products', async (route) => {
    if (route.request().method() === 'GET') return route.fulfill({ json: [] })
    submissions++
    await pending
    return route.fulfill({ status: 201, json: { id: productId, ...route.request().postDataJSON() } })
  })
  try {
    await page.goto('/')
    await openShopping(page)
    await fillProduct(page)
    await page.getByRole('button', { name: 'Add product' }).click()
    await expect.poll(() => submissions).toBe(1)
    await expect(page.getByRole('button', { name: 'Add product' })).toBeDisabled()
    release()
    await expect(page.getByText('Product created.')).toBeVisible()
    expect(submissions).toBe(1)
  } finally {
    release()
  }
})

test('distinguishes confirmed rejection from an unknown outcome', async ({ page }) => {
  await authenticatedFamily(page)
  let attempt = 0
  let reads = 0
  await page.route('**/families/me/products', async (route) => {
    if (route.request().method() === 'GET') {
      reads++
      return route.fulfill({ json: [] })
    }
    attempt++
    if (attempt === 1) return route.fulfill({ status: 400, json: { code: 'MUTATION_REJECTED', error: 'Product rejected.' } })
    if (attempt === 2) {
      return route.fulfill({ status: 201, json: { id: productId, name: 'Different', category: 'Dairy', unit: 'litro' } })
    }
    if (attempt === 3) return route.fulfill({ status: 200, json: { id: productId, ...route.request().postDataJSON() } })
    return route.fulfill({ status: 201, json: { id: productId } })
  })
  await page.goto('/')
  await openShopping(page)
  await fillProduct(page)
  await page.getByRole('button', { name: 'Add product' }).click()
  await expect(page.getByText('Product rejected.')).toBeVisible()
  expect(reads).toBe(1)
  await page.getByRole('button', { name: 'Add product' }).click()
  await expect(page.getByText('Outcome unknown.', { exact: true })).toBeVisible()
  await expect.poll(() => reads).toBe(2)
  await page.getByRole('button', { name: 'Add product' }).click()
  await expect(page.getByText('Outcome unknown.', { exact: true })).toBeVisible()
  await expect.poll(() => reads).toBe(3)
  await page.getByRole('button', { name: 'Add product' }).click()
  await expect.poll(() => reads).toBe(4)
  await expect(page.getByText('Outcome unknown.', { exact: true })).toBeVisible()
  expect(attempt).toBe(4)
})

test('blocks overlapping submissions during a lost response and delayed recovery', async ({ page }) => {
  await authenticatedFamily(page)
  let attempt = 0
  let reads = 0
  let releaseRecovery: () => void = () => {}
  const recovery = new Promise<void>((resolve) => { releaseRecovery = resolve })
  await page.route('**/families/me/products', async (route) => {
    if (route.request().method() === 'POST') {
      attempt++
      return route.abort('failed')
    }
    reads++
    if (reads > 1) await recovery
    return route.fulfill({ status: reads > 1 ? 500 : 200, json: reads > 1 ? { error: 'unavailable' } : [] })
  })
  try {
    await page.goto('/')
    await openShopping(page)
    await fillProduct(page)
    await page.getByRole('button', { name: 'Add product' }).click()
    await expect.poll(() => reads).toBe(2)
    await expect(page.getByRole('button', { name: 'Add product' })).toBeDisabled()
    expect(attempt).toBe(1)
    releaseRecovery()
    await expect(page.getByText('Current state is unknown.', { exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Add product' })).toBeEnabled()
    expect(attempt).toBe(1)
  } finally {
    releaseRecovery()
  }
})

test('requests sign-in again when authentication expires during recovery', async ({ page }) => {
  await authenticatedFamily(page)
  let reads = 0
  await page.route('**/families/me/products', async (route) => {
    if (route.request().method() === 'POST') return route.fulfill({ status: 500 })
    reads++
    return reads === 1 ? route.fulfill({ json: [] }) : route.fulfill({ status: 401 })
  })
  await page.goto('/')
  await openShopping(page)
  await fillProduct(page)
  await page.getByRole('button', { name: 'Add product' }).click()
  await expect(page.getByText('Current state is unknown. Please sign in again.')).toBeVisible()
})

test('shows a confirmed product without disguising an earlier catalog failure as empty', async ({ page }) => {
  await authenticatedFamily(page)
  await page.route('**/families/me/products', async (route) => {
    if (route.request().method() === 'GET') return route.fulfill({ status: 500 })
    return route.fulfill({ status: 201, json: { id: productId, ...route.request().postDataJSON() } })
  })
  await page.goto('/')
  await openShopping(page)
  await expect(page.getByText('Could not load products.')).toBeVisible()
  await fillProduct(page)
  await page.getByRole('button', { name: 'Add product' }).click()
  await expect(page.getByText('Product created.')).toBeVisible()
  await expect(page.getByText('Milk', { exact: true })).toBeVisible()
  await expect(page.getByText('No products yet.')).toHaveCount(0)
})
