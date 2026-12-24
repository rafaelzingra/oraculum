import { expect, test, type Page, type Route } from '@playwright/test'
import { openRecipes } from './helpers'
import { RecipeEmoji } from '../src/services/recipes'

type Ingredient = { name: string; quantity: string; basic: boolean; available: boolean }
type Recipe = {
  id: string; name: string; prepMinutes: number; difficulty: 'easy' | 'medium' | 'hard'; servings: number
  availableCount: number; missingCount: number; ingredients: Ingredient[]; steps: string[]; matchedIngredient?: string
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

type Options = {
  recipes?: (route: Route) => Promise<void> | void; pantry?: unknown[]
  search?: (q: string, route: Route) => Promise<void> | void
}
type State = { requests: string[]; writes: string[]; searches: string[] }

async function setup(page: Page, recipes: Recipe[], options: Options = {}): Promise<State> {
  const state: State = { requests: [], writes: [], searches: [] }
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
  await page.route('**/families/me/recipes/suggestions**', (r) => {
    const q = new URL(r.request().url()).searchParams.get('q')
    if (q !== null) {
      state.searches.push(q)
      if (options.search) return options.search(q, r)
      return r.fulfill({ json: recipes.filter((entry) => entry.name.toLowerCase().includes(q.toLowerCase())) })
    }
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

  test('search asks the API after 300 ms and an empty result is explained', async ({ page }) => {
    const state = await setup(page, all)
    const search = page.getByRole('searchbox', { name: 'Search recipe or ingredient' })
    await search.fill('omel')
    await expect(page.getByRole('listitem')).toHaveCount(1)
    await expect(page.getByRole('listitem')).toContainText('Omelete')
    expect(state.searches).toEqual(['omel'])
    await search.fill('xyz')
    await expect(page.getByText('No recipes match.')).toBeVisible()
    await expect(page.getByText('Showing 0 of 0 recipes')).toBeVisible()
    await search.fill('')
    await expect(page.getByRole('listitem')).toHaveCount(3)
    expect(state.requests).toEqual(['recipes'])
  })

  test('filter keeps working with the search and the counts follow the result', async ({ page }) => {
    await setup(page, all, { search: (_q, r) => r.fulfill({ json: [ready, quickMissing] }) })
    await page.getByRole('searchbox', { name: 'Search recipe or ingredient' }).fill('e')
    await expect(page.getByRole('button', { name: 'All (2)' })).toBeVisible()
    await expect(page.getByText('Showing 2 of 2 recipes')).toBeVisible()
    await page.getByRole('button', { name: 'Missing ingredients (1)' }).click()
    await expect(page.getByRole('listitem')).toHaveCount(1)
    await expect(page.getByText('Showing 1 of 2 recipes')).toBeVisible()
  })

  test('opens the recipe in a dialog and closes it by X, outside and Esc', async ({ page }) => {
    await setup(page, [quickMissing])
    await expect(page.getByRole('button', { name: /Show details/ })).toHaveCount(0)
    const card = page.getByRole('button', { name: 'Omelete, 10 min, easy, 1 missing' })
    await expect(card).toHaveAttribute('aria-haspopup', 'dialog')
    await card.click()
    const dialog = page.getByRole('dialog', { name: 'Omelete' })
    await expect(dialog.getByText('Serves 4')).toBeVisible()
    await expect(dialog.getByText('Eggs — 3')).toContainText('Have')
    await expect(dialog.getByText('Cheese — 2 slices')).toContainText('Missing')
    await expect(dialog.getByText('Cook the rice.')).toBeVisible()
    expect(await noHorizontalScroll(page)).toBe(true)
    await dialog.getByRole('button', { name: 'Close' }).click()
    await expect(dialog).toHaveCount(0)
    await expect(card).toBeFocused()
    await card.click()
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
    await expect(card).toBeFocused()
    await card.focus()
    await page.keyboard.press('Enter')
    await expect(dialog).toBeVisible()
    await page.mouse.click(5, 5)
    await expect(dialog).toHaveCount(0)
    await card.focus()
    await page.keyboard.press('Space')
    await expect(dialog).toBeVisible()
  })

  test('shows singular and plural missing texts', async ({ page }) => {
    await setup(page, all)
    await expect(page.getByRole('listitem').filter({ hasText: 'Omelete' })).toContainText('1 missing')
    await expect(page.getByRole('listitem').filter({ hasText: 'Feijoada' })).toContainText('3 missing')
  })

  test('a long name takes at most two lines and the dialog shows it whole', async ({ page }) => {
    const name = 'Macarrão cremoso ao molho de queijo com frango desfiado e legumes assados no forno'
    await setup(page, [recipe('macarrao-longo', name)])
    const title = page.getByRole('listitem').locator('strong')
    const lines = await title.evaluate((el) => Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight)))
    expect(lines).toBeLessThanOrEqual(2)
    expect(await noHorizontalScroll(page)).toBe(true)
    await page.getByRole('listitem').getByRole('button').click()
    await expect(page.getByRole('dialog', { name })).toBeVisible()
  })

  test('the filters stay on one row with their own horizontal scroll', async ({ page }) => {
    await setup(page, all)
    const tops = await page.locator('.recipe-tabs .button').evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().top)))
    expect(new Set(tops).size).toBe(1)
    expect(await noHorizontalScroll(page)).toBe(true)
    const tabs = page.locator('.recipe-tabs')
    expect(await tabs.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true)
    // Rolagem feita pelo teste, sem depender do auto-scroll do clique.
    await tabs.evaluate((el) => { el.scrollLeft = el.scrollWidth })
    const inside = await page.getByRole('button', { name: 'Quick (2)' }).evaluate((el) => {
      const box = el.getBoundingClientRect()
      const area = el.closest('.recipe-tabs')!.getBoundingClientRect()
      return box.left >= area.left - 1 && box.right <= area.right + 1
    })
    expect(inside).toBe(true)
    await page.getByRole('button', { name: 'Quick (2)' }).click()
    await expect(page.getByRole('button', { name: 'Quick (2)' })).toHaveAttribute('aria-pressed', 'true')
  })

  test('texts in Portuguese, card label and language change with the dialog open', async ({ page }) => {
    await setup(page, all)
    await page.getByRole('button', { name: 'Language EN. Switch to PT' }).click()
    await expect(page.getByRole('listitem').filter({ hasText: 'Arroz com feijão' })).toContainText('Você tem tudo')
    await expect(page.getByRole('listitem').filter({ hasText: 'Omelete' })).toContainText('Falta 1')
    await expect(page.getByRole('listitem').filter({ hasText: 'Feijoada' })).toContainText('Faltam 3')
    const card = page.getByRole('button', { name: 'Omelete, 10 min, fácil, Falta 1' })
    await expect(card).toBeVisible()
    await card.click()
    const dialog = page.getByRole('dialog', { name: 'Omelete' })
    await expect(dialog.getByText('Rende 4')).toBeVisible()
    await expect(dialog).toContainText('10 min · fácil')
    await page.getByRole('button', { name: 'Idioma PT. Mudar para EN' }).dispatchEvent('click')
    await expect(dialog.getByText('Serves 4')).toBeVisible()
    await expect(dialog).toContainText('10 min · easy')
    await expect(dialog).toContainText('1 missing')
  })

  test('sends no write request', async ({ page }) => {
    const state = await setup(page, all)
    await page.getByRole('button', { name: /^Omelete, / }).click()
    await page.getByRole('searchbox', { name: 'Search recipe or ingredient' }).fill('a')
    expect(state.writes).toEqual([])
  })
})

test.describe('recipes on mobile', () => {
  test('has no horizontal scroll and 44 px targets at 360 px', async ({ page }) => {
    await setup(page, [ready, quickMissing, slowMissing])
    expect(await noHorizontalScroll(page)).toBe(true)
    const controls = page.locator('main').getByRole('button').or(page.getByRole('searchbox', { name: 'Search recipe or ingredient' }))
    const boxes = await controls.evaluateAll((elements) => elements.map((element) => element.getBoundingClientRect().height))
    expect(boxes.length).toBeGreaterThan(5)
    for (const height of boxes) expect(height).toBeGreaterThanOrEqual(44)
  })
})

test.describe('recipe grid', () => {
  const many = Array.from({ length: 8 }, (_, i) => recipe(`r${i}`, `Receita ${i}`))

  test('360 px shows four whole cards in two columns', async ({ page }) => {
    await setup(page, many)
    const boxes = await page.getByRole('listitem').evaluateAll((els) => els.slice(0, 4).map((el) => { const r = el.getBoundingClientRect(); return { left: Math.round(r.left), bottom: r.bottom } }))
    for (const box of boxes) expect(box.bottom).toBeLessThanOrEqual(740)
    expect(new Set(boxes.map((box) => box.left)).size).toBe(2)
  })

  for (const [width, columns] of [[768, 3], [1440, 4]] as const) {
    test(`${width} px uses ${columns} columns`, async ({ page }) => {
      await setup(page, many)
      await page.setViewportSize({ width, height: 900 })
      const lefts = await page.getByRole('listitem').evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().left)))
      expect(new Set(lefts.slice(0, 8)).size).toBe(columns)
    })
  }
})

test.describe('recipe search by ingredient', () => {
  const found = recipe('creme', 'Creme de milho', { matchedIngredient: 'Creme de leite', availableCount: 0, missingCount: 2 })
  const byName = recipe('leite-arroz', 'Arroz com leite')

  for (const width of [360, 1440]) for (const dark of [false, true]) for (const pt of [false, true]) {
    test(`card with "${pt ? 'Leva' : 'Has'} ..." fits: ${width} px, ${dark ? 'dark' : 'light'}, ${pt ? 'pt' : 'en'}`, async ({ page }) => {
      const long = recipe('longa', 'Macarrão cremoso ao molho de queijo com frango desfiado e legumes assados',
        { matchedIngredient: 'Creme de leite culinário', availableCount: 0, missingCount: 2 })
      await setup(page, [ready], { search: (_q, r) => r.fulfill({ json: [byName, found, long] }) })
      await page.setViewportSize({ width, height: width === 360 ? 740 : 900 })
      if (dark) await page.locator('.theme-toggle').click()
      if (pt) await page.getByRole('button', { name: 'Language EN. Switch to PT' }).click()
      const has = pt ? 'Leva ' : 'Has '
      await page.getByRole('searchbox', { name: pt ? 'Buscar receita ou ingrediente' : 'Search recipe or ingredient' }).fill('leite')
      await expect(page.getByRole('listitem')).toHaveCount(3)
      await expect(page.getByRole('listitem').filter({ hasText: 'Arroz com leite' })).not.toContainText(has)
      await expect(page.getByRole('listitem').filter({ hasText: 'Creme de milho' })).toContainText(`${has}Creme de leite`)
      if (!pt) await expect(page.getByRole('button', { name: 'Creme de milho, 30 min, easy, 2 missing, Has Creme de leite' })).toBeVisible()
      const card = page.getByRole('listitem').filter({ hasText: 'Macarrão cremoso' }).locator('button.recipe-card')
      const fit = await card.evaluate((el) => {
        const box = el.getBoundingClientRect()
        const found = el.querySelector('span.recipe-found')!
        const inside = (child: Element) => {
          const rect = child.getBoundingClientRect()
          return rect.right <= box.right + 0.5 && rect.bottom <= box.bottom + 0.5
        }
        return { card: el.scrollWidth <= el.clientWidth, found: found.scrollWidth <= found.clientWidth,
          foundInside: inside(found), badgeInside: inside(el.querySelector('.recipe-badge')!) }
      })
      expect(fit).toEqual({ card: true, found: true, foundInside: true, badgeInside: true })
      expect(await noHorizontalScroll(page)).toBe(true)
    })
  }

  test('empty pantry shows only the box and the notice, filters come back with a search', async ({ page }) => {
    await setup(page, [], { search: (_q, r) => r.fulfill({ json: [found] }) })
    const search = page.getByRole('searchbox', { name: 'Search recipe or ingredient' })
    await expect(search).toBeVisible()
    await expect(page.getByText('Register purchases to get recipe suggestions.')).toBeVisible()
    await expect(page.getByRole('button', { name: /^All/ })).toHaveCount(0)
    await expect(page.getByText(/^Showing/)).toHaveCount(0)
    await search.fill('leite')
    await expect(page.getByRole('listitem')).toHaveCount(1)
    await expect(page.getByRole('button', { name: 'All (1)' })).toBeVisible()
    await expect(page.getByText('Showing 1 of 1 recipes')).toBeVisible()
    await search.fill('')
    await expect(page.getByRole('listitem')).toHaveCount(0)
    await expect(page.getByText('Register purchases to get recipe suggestions.')).toBeVisible()
    await expect(page.getByRole('button', { name: /^All/ })).toHaveCount(0)
  })

  test('an old response never overwrites the newest search', async ({ page }) => {
    let release: () => void = () => undefined
    const gate = new Promise<void>((resolve) => { release = resolve })
    const state = await setup(page, [ready], { search: async (q, r) => {
      if (q === 'le') {
        await gate
        await r.fulfill({ json: [ready] })
      } else await r.fulfill({ json: [found] })
    } })
    const search = page.getByRole('searchbox', { name: 'Search recipe or ingredient' })
    await search.fill('le')
    await expect.poll(() => state.searches).toEqual(['le'])
    await search.fill('leite')
    await expect(page.getByRole('listitem')).toContainText('Creme de milho')
    release()
    await page.waitForTimeout(200)
    await expect(page.getByRole('listitem')).toHaveCount(1)
    await expect(page.getByRole('listitem')).toContainText('Creme de milho')
  })

  test('a failed search shows the error and clearing the text returns to the suggestions', async ({ page }) => {
    await setup(page, [ready], { search: (_q, r) => r.fulfill({ status: 500, json: {} }) })
    const search = page.getByRole('searchbox', { name: 'Search recipe or ingredient' })
    await search.fill('leite')
    await expect(page.getByRole('alert')).toHaveText('Could not load recipes.')
    await expect(search).toBeVisible()
    await search.fill('')
    await expect(page.getByRole('alert')).toHaveCount(0)
    await expect(page.getByRole('listitem')).toHaveCount(1)
  })

  test('texts in Portuguese', async ({ page }) => {
    await setup(page, [ready], { search: (_q, r) => r.fulfill({ json: [found] }) })
    await page.getByRole('button', { name: 'Language EN. Switch to PT' }).click()
    const search = page.getByRole('searchbox', { name: 'Buscar receita ou ingrediente' })
    await search.fill('leite')
    await expect(page.getByRole('listitem')).toContainText('Leva Creme de leite')
  })
})

test('RecipeEmoji maps ids and falls back', () => {
  expect(RecipeEmoji('frango-assado')).toBe('🍗')
  expect(RecipeEmoji('arroz-doce')).toBe('🍮')
  expect(RecipeEmoji('arroz-com-feijao')).toBe('🍚')
  expect(RecipeEmoji('omelete-de-queijo')).toBe('🍳')
  expect(RecipeEmoji('xyz')).toBe('🍽️')
})
