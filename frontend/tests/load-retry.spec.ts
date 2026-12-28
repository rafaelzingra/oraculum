import { expect, test, type Page, type Route } from '@playwright/test'

// Feature 078 (US2): toda carga que falha mostra "Tentar de novo" e repete só a chamada que falhou.
const failure = (page: Page) => page.locator('.load-error')
const tryAgain = (page: Page) => page.getByRole('button', { name: 'Try again' })
const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const sample = { id: uuid(1), name: 'Rice', category: 'pantry_staples', unit: 'unidade' }

type Calls = Record<string, number>

/** Primeira chamada com o status dado (500 por padrão), as seguintes com a resposta boa. */
function flaky(calls: Calls, key: string, ok: unknown, failures = 1, status = 500) {
  return (route: Route) => {
    calls[key] = (calls[key] ?? 0) + 1
    return calls[key] <= failures ? route.fulfill({ status, json: { error: 'Failed.' } }) : route.fulfill({ json: ok })
  }
}

async function setup(page: Page, calls: Calls, over: Record<string, (route: Route) => unknown> = {}) {
  await page.setViewportSize({ width: 360, height: 740 })
  const handlers: Record<string, unknown> = {
    members: [], stores: [], purchases: [], products: [sample], pantry: [], suggestions: [], list: [],
  }
  const serve = (key: string, glob: string) => page.route(glob, over[key] ?? ((route) => {
    calls[key] = (calls[key] ?? 0) + 1
    return route.fulfill({ json: handlers[key] })
  }))
  await page.route('**/actuator/health', (route) => route.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (route) => route.fulfill({ json: { id: 'user-1', email: 'person@example.com' } }))
  await serve('family', '**/families/me')
  if (!over.family) {
    await page.unroute('**/families/me')
    await page.route('**/families/me', (route) => route.fulfill({ json: { id: 'family-1', name: 'Family' } }))
  }
  await serve('members', '**/families/me/members')
  await serve('stores', '**/families/me/stores')
  await serve('purchases', '**/families/me/purchases')
  await serve('products', '**/families/me/products')
  await serve('pantry', '**/families/me/pantry')
  await serve('suggestions', '**/families/me/shopping-list/suggestions')
  await serve('list', '**/families/me/shopping-list')
  await serve('recipes', '**/families/me/recipes/suggestions**')
}

test.describe('retry only the read that failed', () => {
  test('pantry', async ({ page }) => {
    const calls: Calls = {}
    await setup(page, calls, { pantry: flaky(calls, 'pantry', [{ productId: uuid(1), name: 'Rice', category: 'pantry_staples', unit: 'unidade', status: 'in_stock', adjusted: false, lastPurchaseDate: '2026-12-01' }]) })
    await page.goto('/#pantry')
    await expect(failure(page)).toBeVisible()
    await tryAgain(page).click()
    await expect(failure(page)).toHaveCount(0)
    await expect(page.getByText('Rice').first()).toBeVisible()
    expect(calls.pantry).toBe(2)
  })

  test('insights', async ({ page }) => {
    const calls: Calls = {}
    await setup(page, calls, { purchases: flaky(calls, 'purchases', []) })
    await page.goto('/#insights')
    await expect(failure(page)).toBeVisible()
    await tryAgain(page).click()
    await expect(failure(page)).toHaveCount(0)
    expect(calls.purchases).toBe(2)
  })

  test('recipes', async ({ page }) => {
    const calls: Calls = {}
    await setup(page, calls, { recipes: flaky(calls, 'recipes', []) })
    await page.goto('/#recipes')
    await expect(failure(page)).toBeVisible()
    await tryAgain(page).click()
    await expect(failure(page)).toHaveCount(0)
    expect(calls.recipes).toBe(2)
  })

  test('shopping list without a stored list', async ({ page }) => {
    const calls: Calls = {}
    await setup(page, calls, { list: flaky(calls, 'list', []) })
    await page.goto('/#shopping-list/list')
    await expect(failure(page)).toBeVisible()
    await tryAgain(page).click()
    await expect(page.getByText('The list is empty.', { exact: false }).or(page.getByRole('heading', { name: 'Shopping list' }).first())).toBeVisible()
    await expect(tryAgain(page)).toHaveCount(0)
    expect(calls.list).toBe(2)
  })

  test('purchase history repeats only the purchases', async ({ page }) => {
    const calls: Calls = {}
    await setup(page, calls, { purchases: flaky(calls, 'purchases', []) })
    await page.goto('/#shopping-list/history')
    await expect(failure(page)).toBeVisible()
    await tryAgain(page).click()
    await expect(failure(page)).toHaveCount(0)
    expect(calls.purchases).toBe(2)
    expect(calls.stores).toBe(1)
  })

  test('manual purchase repeats only the stores', async ({ page }) => {
    const calls: Calls = {}
    await setup(page, calls, { stores: flaky(calls, 'stores', [{ id: uuid(2), name: 'Market' }]) })
    await page.goto('/#shopping-list/manual')
    await expect(failure(page)).toBeVisible()
    await tryAgain(page).click()
    await expect(failure(page)).toHaveCount(0)
    expect(calls.stores).toBe(2)
    expect(calls.purchases).toBe(1)
    expect(calls.products).toBe(1)
  })

  test('manual purchase repeats only the product catalog (ShoppingPage)', async ({ page }) => {
    const calls: Calls = {}
    await setup(page, calls, { products: flaky(calls, 'products', [sample]) })
    await page.goto('/#shopping-list/manual')
    await expect(failure(page)).toBeVisible()
    await tryAgain(page).click()
    await expect(failure(page)).toHaveCount(0)
    expect(calls.products).toBe(2)
    expect(calls.stores).toBe(1)
    expect(calls.purchases).toBe(1)
  })

  test('products tab (ProductsTab and ProductCatalog)', async ({ page }) => {
    const calls: Calls = {}
    await setup(page, calls, { products: flaky(calls, 'products', [sample]) })
    await page.goto('/#settings/products')
    await expect(failure(page)).toBeVisible()
    await tryAgain(page).click()
    await expect(failure(page)).toHaveCount(0)
    await expect(page.getByText('Rice').first()).toBeVisible()
    expect(calls.products).toBe(2)
  })

  test('markets: stores and purchases are retried separately', async ({ page }) => {
    const calls: Calls = {}
    await setup(page, calls, {
      stores: flaky(calls, 'stores', [{ id: uuid(2), name: 'Market' }]),
      purchases: flaky(calls, 'purchases', []),
    })
    await page.goto('/#settings/markets')
    // Na página só há a falha dos mercados; a das compras aparece na janela do mercado (Feature 082).
    await expect(tryAgain(page)).toHaveCount(1)
    await tryAgain(page).click()
    await page.getByRole('button', { name: /^Market/ }).click()
    expect(calls.stores).toBe(2)
    expect(calls.purchases).toBe(1)
    await expect(tryAgain(page)).toHaveCount(1)
    await tryAgain(page).click()
    await expect(tryAgain(page)).toHaveCount(0)
    expect(calls.stores).toBe(2)
    expect(calls.purchases).toBe(2)
  })
})

test.describe('family', () => {
  test('family load error repeats only the family', async ({ page }) => {
    const calls: Calls = {}
    await setup(page, calls, { family: flaky(calls, 'family', { id: 'family-1', name: 'Family' }) })
    await page.goto('/#settings/family')
    await expect(failure(page)).toBeVisible()
    expect(calls.members ?? 0).toBe(0)
    await tryAgain(page).click()
    await expect(failure(page)).toHaveCount(0)
    await expect(page.getByRole('heading', { name: 'Family' }).first()).toBeVisible()
    expect(calls.family).toBe(2)
  })

  test('members load error repeats only the members', async ({ page }) => {
    const calls: Calls = {}
    let familyCalls = 0
    await setup(page, calls, { members: flaky(calls, 'members', []) })
    await page.route('**/families/me', (route) => { familyCalls += 1; return route.fulfill({ json: { id: 'family-1', name: 'Family' } }) })
    await page.goto('/#settings/family')
    await expect(failure(page)).toBeVisible()
    const before = familyCalls
    await tryAgain(page).click()
    await expect(failure(page)).toHaveCount(0)
    expect(calls.members).toBe(2)
    expect(familyCalls).toBe(before)
  })
})

test.describe('expired session shows no retry button', () => {
  for (const [name, hash, key] of [
    ['pantry', '#pantry', 'pantry'],
    ['insights', '#insights', 'purchases'],
    ['recipes', '#recipes', 'recipes'],
    ['products', '#settings/products', 'products'],
    ['markets', '#settings/markets', 'stores'],
  ] as const) {
    test(name, async ({ page }) => {
      const calls: Calls = {}
      await setup(page, calls, { [key]: flaky(calls, key, [], 99, 401) })
      await page.goto(`/${hash}`)
      await expect(page.locator('.load-error').first()).toContainText('sign in')
      await expect(tryAgain(page)).toHaveCount(0)
    })
  }
})

test.describe('retry button is single-shot while loading', () => {
  test('catalog of the manual purchase: a double click reads once', async ({ page }) => {
    const calls: Calls = {}
    await setup(page, calls, { products: flaky(calls, 'products', [sample]) })
    await page.goto('/#shopping-list/manual')
    await expect(failure(page)).toBeVisible()
    await tryAgain(page).click({ clickCount: 2 })
    await expect(failure(page)).toHaveCount(0)
    expect(calls.products).toBe(2)
  })

  test('purchase history: a double click reads once', async ({ page }) => {
    const calls: Calls = {}
    await setup(page, calls, { purchases: flaky(calls, 'purchases', []) })
    await page.goto('/#shopping-list/history')
    await expect(failure(page)).toBeVisible()
    await tryAgain(page).click({ clickCount: 2 })
    await expect(failure(page)).toHaveCount(0)
    expect(calls.purchases).toBe(2)
  })

  test('family members: a double click reads once', async ({ page }) => {
    const calls: Calls = {}
    await setup(page, calls, { members: flaky(calls, 'members', []) })
    await page.goto('/#settings/family')
    await expect(failure(page)).toBeVisible()
    await tryAgain(page).click({ clickCount: 2 })
    await expect(failure(page)).toHaveCount(0)
    expect(calls.members).toBe(2)
  })
})
