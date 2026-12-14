import { expect, test, type Page, type Route } from '@playwright/test'
import { openRecipes } from './helpers'

type Ingredient = { name: string; quantity: string; basic: boolean; available: boolean }
type Recipe = {
  id: string; name: string; prepMinutes: number; difficulty: 'easy' | 'medium' | 'hard'; servings: number
  availableCount: number; missingCount: number; ingredients: Ingredient[]; steps: string[]
}

const recipe = (id: string, name: string, over: Partial<Recipe> = {}): Recipe => ({
  id, name, prepMinutes: 30, difficulty: 'easy', servings: 4, availableCount: 2, missingCount: 0,
  ingredients: [
    { name: 'Rice', quantity: '2 cups', basic: false, available: true },
    { name: 'Beans', quantity: '1 cup', basic: false, available: true },
    { name: 'Salt', quantity: 'to taste', basic: true, available: true },
  ],
  steps: ['Cook the rice.', 'Serve.'], ...over,
})

const ready = recipe('arroz', 'Arroz com feijão')
const quickMissing = recipe('omelete', 'Omelete', { prepMinutes: 10, availableCount: 1, missingCount: 1,
  ingredients: [
    { name: 'Eggs', quantity: '3', basic: false, available: true },
    { name: 'Cheese', quantity: '2 slices', basic: false, available: false },
  ] })
const slowMissing = recipe('feijoada', 'Feijoada', { prepMinutes: 90, difficulty: 'hard', availableCount: 1, missingCount: 3 })

type Options = { recipes?: (route: Route) => Promise<void> | void; pantry?: unknown[] }
type State = { requests: string[]; writes: string[] }

async function setup(page: Page, recipes: Recipe[], options: Options = {}): Promise<State> {
  const state: State = { requests: [], writes: [] }
  await page.setViewportSize({ width: 360, height: 740 })
  page.on('request', (request) => {
    if (request.method() !== 'GET' && !request.url().includes('/actuator')) state.writes.push(`${request.method()} ${request.url()}`)
  })
  await page.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (r) => r.fulfill({ json: { id: 'user', email: 'person@example.com' } }))
  await page.route('**/families/me', (r) => r.fulfill({ json: { id: 'family', name: 'Family' } }))
  await page.route('**/families/me/members', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/products', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/stores', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/purchases', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/pantry', (r) => { state.requests.push('pantry'); return r.fulfill({ json: options.pantry ?? [] }) })
  await page.route('**/families/me/recipes/suggestions', (r) => {
    state.requests.push('recipes')
    return options.recipes ? options.recipes(r) : r.fulfill({ json: recipes })
  })
  await page.goto('/#family')
  await openRecipes(page)
  return state
}

const noHorizontalScroll = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)

test.describe('recipe suggestions list', () => {
  test('shows the notice, one card per recipe and the badges', async ({ page }) => {
    const state = await setup(page, [ready, quickMissing])
    await expect(page.getByText('Suggestions are estimated from your pantry and product names.')).toBeVisible()
    await expect(page.getByRole('listitem')).toHaveCount(2)
    const first = page.getByRole('listitem').filter({ hasText: 'Arroz com feijão' })
    await expect(first).toContainText('30 min')
    await expect(first).toContainText('You have everything')
    await expect(page.getByRole('listitem').filter({ hasText: 'Omelete' })).toContainText('1 missing')
    expect(await noHorizontalScroll(page)).toBe(true)
    expect(state.requests).toEqual(['recipes'])
    expect(state.writes).toEqual([])
  })

  test('explains an empty list with no products', async ({ page }) => {
    const state = await setup(page, [])
    await expect(page.getByText('Register purchases to get recipe suggestions.')).toBeVisible()
    expect(state.requests).toEqual(['recipes', 'pantry'])
  })

  test('explains an empty list when products exist but nothing matches', async ({ page }) => {
    await setup(page, [], { pantry: [{
      productId: '00000000-0000-4000-8000-000000000101', name: 'Soap', category: 'cleaning', unit: 'unidade',
      status: 'in_stock', adjusted: false, lastPurchaseDate: '2026-12-01' }] })
    await expect(page.getByText('No recipes match your pantry yet.')).toBeVisible()
  })

  test('shows loading and failure states', async ({ page }) => {
    let release: () => void = () => undefined
    const gate = new Promise<void>((resolve) => { release = resolve })
    await setup(page, [], { recipes: async (r) => { await gate; await r.fulfill({ status: 500, json: {} }) } })
    await expect(page.getByText('Loading recipes...')).toBeVisible()
    release()
    await expect(page.getByRole('alert')).toHaveText('Could not load recipes.')
  })

  test('rejects a malformed response', async ({ page }) => {
    await setup(page, [], { recipes: (r) => r.fulfill({ json: [{ id: 1 }] }) })
    await expect(page.getByRole('alert')).toHaveText('Invalid recipes response.')
  })

  test('asks to sign in again when the session expired', async ({ page }) => {
    await setup(page, [], { recipes: (r) => r.fulfill({ status: 401, json: {} }) })
    await expect(page.getByRole('alert')).toHaveText('Please sign in again.')
  })
})

test.describe('recipe filters, search and detail', () => {
  const all = [ready, quickMissing, slowMissing]

  test('tabs show client-side counts and filter the list', async ({ page }) => {
    const state = await setup(page, all)
    await expect(page.getByRole('button', { name: 'All (3)' })).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByRole('button', { name: 'With what I have (1)' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Missing ingredients (2)' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Quick (2)' })).toBeVisible()
    await page.getByRole('button', { name: 'Missing ingredients (2)' }).click()
    await expect(page.getByRole('listitem')).toHaveCount(2)
    await expect(page.getByText('Showing 2 of 3 recipes')).toBeVisible()
    await page.getByRole('button', { name: 'Quick (2)' }).click()
    await expect(page.getByRole('listitem').filter({ hasText: 'Feijoada' })).toHaveCount(0)
    await page.getByRole('button', { name: 'With what I have (1)' }).click()
    await expect(page.getByRole('listitem')).toHaveCount(1)
    expect(state.requests).toEqual(['recipes'])
  })

  test('search ignores accents and case, and an empty result is explained', async ({ page }) => {
    await setup(page, all)
    const search = page.getByRole('searchbox', { name: 'Search recipes' })
    await search.fill('FEIJÃO')
    await expect(page.getByRole('listitem')).toHaveCount(1)
    await expect(page.getByRole('listitem')).toContainText('Arroz com feijão')
    await search.fill('omel')
    await expect(page.getByRole('listitem')).toHaveCount(1)
    await expect(page.getByRole('listitem')).toContainText('Omelete')
    await search.fill('cheese')
    await expect(page.getByText('No recipes match.')).toBeVisible()
    await search.fill('xyz')
    await expect(page.getByText('No recipes match.')).toBeVisible()
  })

  test('expands and collapses the detail with ingredients and steps', async ({ page }) => {
    await setup(page, [quickMissing])
    const toggle = page.getByRole('button', { name: 'Show details of Omelete' })
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await toggle.click()
    const hide = page.getByRole('button', { name: 'Hide details of Omelete' })
    await expect(hide).toHaveAttribute('aria-expanded', 'true')
    await expect(page.getByText('Serves 4')).toBeVisible()
    await expect(page.getByText('Eggs — 3')).toContainText('Have')
    await expect(page.getByText('Cheese — 2 slices')).toContainText('Missing')
    await expect(page.getByText('Cook the rice.')).toBeVisible()
    expect(await noHorizontalScroll(page)).toBe(true)
    await hide.click()
    await expect(page.getByText('Cook the rice.')).toHaveCount(0)
  })

  test('sends no write request', async ({ page }) => {
    const state = await setup(page, all)
    await page.getByRole('button', { name: 'Show details of Omelete' }).click()
    await page.getByRole('searchbox', { name: 'Search recipes' }).fill('a')
    expect(state.writes).toEqual([])
  })
})

test.describe('recipes on mobile', () => {
  test('has no horizontal scroll and 44 px targets at 360 px', async ({ page }) => {
    await setup(page, [ready, quickMissing, slowMissing])
    await page.getByRole('button', { name: 'Show details of Omelete' }).click()
    expect(await noHorizontalScroll(page)).toBe(true)
    const controls = page.locator('main').getByRole('button').or(page.getByRole('searchbox', { name: 'Search recipes' }))
    const boxes = await controls.evaluateAll((elements) => elements.map((element) => element.getBoundingClientRect().height))
    expect(boxes.length).toBeGreaterThan(5)
    for (const height of boxes) expect(height).toBeGreaterThanOrEqual(44)
  })
})
