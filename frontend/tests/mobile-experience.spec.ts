import { expect, test, type Locator, type Page } from '@playwright/test'
import { withSummary } from './helpers'

// Feature 021: experiência mobile a 360 px (Spec, US1 a US3, SC-001 a SC-004).
test.use({ viewport: { width: 360, height: 740 } })

const qrImage = 'tests/fixtures/receipt-qr.png'
const accessKey = '35261212345678000195650010000001231123456784'
const store = { id: '00000000-0000-4000-8000-000000000001', name: 'Supermercado Bairro Nobre Avenida Central Unidade' }
const milk = { id: '00000000-0000-4000-8000-000000000011', name: 'Leite integral de uma marca com nome muito longo', category: 'dairy_eggs_deli', unit: 'litro' }
const rice = { id: '00000000-0000-4000-8000-000000000012', name: 'Rice', category: 'pantry_staples', unit: 'quilograma' }
const products = [milk, rice]
const necessaryItem = { ...milk, id: '00000000-0000-4000-8000-000000000021', productId: milk.id, status: 'necessary', fixed: false }
const completedItem = { ...rice, id: '00000000-0000-4000-8000-000000000022', productId: rice.id, status: 'completed', fixed: false }
const purchase = withSummary({
  id: '00000000-0000-4000-8000-000000000031',
  date: '2026-12-10',
  store,
  items: [
    { product: milk, quantity: '2', unitPrice: '5.49' },
    { product: rice, quantity: '1', unitPrice: '24.90' },
  ],
})
const receiptDraft = {
  accessKey, issueDate: '2026-12-12', issuerName: 'MERCADO EXEMPLO LTDA', alreadyImported: false,
  items: [{ description: 'ARROZ TIPO 1 5KG', quantity: '1', unit: 'UN', unitPrice: '24.90', suggestedProduct: null }],
}

type Options = { family?: boolean; list?: 'items' | 'empty' | 'error' | 'slow' }

async function setup(page: Page, { family = true, list = 'items' }: Options = {}) {
  let items = [necessaryItem, completedItem]
  await page.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (r) => r.fulfill({ json: { id: 'user', email: 'person@example.com' } }))
  await page.route('**/families/me', (r) => family
    ? r.fulfill({ json: { id: 'family', name: 'Family' } })
    : r.fulfill({ status: 404, json: { message: 'Family not found' } }))
  await page.route('**/families/me/members', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/users', (r) => r.fulfill({ json: [{ email: 'person@example.com' }] }))
  await page.route('**/families/me/invitations/active', (r) => r.fulfill({ json: { invitation: null } }))
  await page.route('**/families/me/products', (r) => r.fulfill({ json: products }))
  await page.route('**/families/me/stores', (r) => r.fulfill({ json: [store] }))
  await page.route('**/families/me/pantry', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/receipt-imports', (r) => r.fulfill({ json: receiptDraft }))
  await page.route('**/families/me/purchases', (r) => r.request().method() === 'GET'
    ? r.fulfill({ json: [purchase] })
    : r.fulfill({ status: 201, json: withSummary({ ...purchase, id: '00000000-0000-4000-8000-000000000032' }) }))
  await page.route('**/families/me/shopping-list/suggestions', (route) => route.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list', async (r) => {
    if (list === 'error') return r.fulfill({ status: 500 })
    if (list === 'slow') await new Promise((resolve) => setTimeout(resolve, 1000))
    return r.fulfill({ json: list === 'empty' ? [] : items })
  })
  await page.route('**/families/me/shopping-list/items/*/status', (r) => {
    const { status } = r.request().postDataJSON() as { status: string }
    const id = r.request().url().split('/').at(-2)
    items = items.map((item) => item.id === id ? { ...item, status } : item)
    return r.fulfill({ json: items.find((item) => item.id === id) })
  })
  await page.route('**/families/me/shopping-list/items/*', (r) => {
    const id = r.request().url().split('/').at(-1)!
    items = items.filter((item) => item.id !== id)
    return r.fulfill({ json: { id, deleted: true } })
  })
  await page.goto('/')
}

const navigation = (page: Page) => page.getByRole('navigation', { name: 'Main navigation' })
const navLink = (page: Page, name: string) => navigation(page).getByRole('link', { name, exact: true })

async function goTo(page: Page, name: string) {
  await navLink(page, name).click()
  await expect(page.getByRole('heading', { name, level: 1 })).toBeInViewport()
}

async function expectTouchTarget(locator: Locator) {
  const box = await locator.boundingBox()
  expect(box, 'element is rendered').not.toBeNull()
  expect(box!.height).toBeGreaterThanOrEqual(44)
  expect(box!.width).toBeGreaterThanOrEqual(44)
}

async function expectNoHorizontalScroll(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
}

/** Topo do elemento fixo: o conteúdo deve terminar acima dele. */
async function topOf(locator: Locator) {
  const box = await locator.boundingBox()
  expect(box, 'element is rendered').not.toBeNull()
  return box!.y
}

const bottomBar = (page: Page) => page.locator('#application-navigation')
const fab = (page: Page) => page.getByRole('link', { name: 'Read receipt' })

test.describe('US1: bottom navigation', () => {
  test('shows the available destinations with touch targets and the current area', async ({ page }) => {
    await setup(page)
    await expect(page.getByRole('button', { name: 'Navigation menu' })).toBeHidden()
    await expect(page.getByRole('search', { name: 'Search unavailable' })).toBeHidden()
    await expect(page.getByRole('button', { name: 'Notifications unavailable' })).toBeHidden()
    await expect(page.locator('.topbar').getByText('Oraculum')).toBeVisible()
    await expect(page.locator('.profile-menu summary')).toBeVisible()

    for (const name of ['Family', 'Shopping', 'Pantry', 'Markets']) {
      await expect(navLink(page, name)).toBeVisible()
      await expect(navLink(page, name)).toBeInViewport()
      await expectTouchTarget(navLink(page, name))
    }
    await expect(navigation(page).getByText('Dashboard')).toBeHidden()
    await expect(navigation(page).getByRole('link', { name: 'Family members' })).toHaveCount(0)
    await expect(navLink(page, 'Family')).toHaveAttribute('aria-current', 'page')

    const barTop = await topOf(bottomBar(page))
    expect(barTop).toBeGreaterThan(600)
    await expectNoHorizontalScroll(page)
  })

  test('opens each area at the top with one tap', async ({ page }) => {
    await setup(page)
    await goTo(page, 'Shopping')
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
    for (const name of ['Pantry', 'Markets', 'Family', 'Shopping']) {
      await navLink(page, name).click()
      await expect(page.getByRole('heading', { name, level: 1 })).toBeInViewport()
      await expect(navLink(page, name)).toHaveAttribute('aria-current', 'page')
      expect(await page.evaluate(() => window.scrollY)).toBe(0)
    }
  })

  test('shows only Family without a family', async ({ page }) => {
    await setup(page, { family: false })
    await expect(navLink(page, 'Family')).toBeVisible()
    await expect(navigation(page).getByRole('link')).toHaveCount(1)
    await expect(fab(page)).toHaveCount(0)
  })

  test('keeps the last content above the bottom bar', async ({ page }) => {
    await setup(page)
    await goTo(page, 'Markets')
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
    const lastPanel = page.locator('.application-content > *').last()
    const box = await lastPanel.boundingBox()
    expect(box!.y + box!.height).toBeLessThanOrEqual(await topOf(bottomBar(page)))
  })

  test('keeps the desktop shell above 720 px', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await setup(page)
    await expect(page.locator('.sidebar .brand')).toBeVisible()
    await expect(page.getByRole('search', { name: 'Search unavailable' })).toBeVisible()
    await expect(page.locator('.topbar-brand')).toBeHidden()
    const sidebar = await bottomBar(page).boundingBox()
    expect(sidebar!.x).toBe(0)
    expect(sidebar!.height).toBeGreaterThan(700)
    await goTo(page, 'Shopping')
    await expect(fab(page)).toBeHidden()
    await expect(page.getByRole('button', { name: `More actions for ${milk.name}` })).toBeHidden()
    await expect(page.getByRole('button', { name: `Remove ${milk.name} from shopping list` })).toBeVisible()
  })
})

test.describe('US2: shopping list in the store', () => {
  test('shows items as cards with a one-tap status and a completed label', async ({ page }) => {
    await setup(page)
    await goTo(page, 'Shopping')
    const needed = page.getByRole('region', { name: 'Needed items' }).getByRole('listitem')
    await expect(needed).toHaveCount(1)
    await expect(needed).toContainText(milk.name)
    await expect(needed).toContainText('Dairy, Eggs & Deli')
    await expect(needed).toContainText('litro')
    await expectTouchTarget(page.getByRole('button', { name: `Complete ${milk.name}` }))
    await expectTouchTarget(page.getByRole('button', { name: `More actions for ${milk.name}` }))
    await expectTouchTarget(page.getByRole('button', { name: 'Add to list' }))

    const completed = page.getByRole('region', { name: 'Completed items' }).getByRole('listitem')
    await expect(completed).toContainText('Completed')
    await expect(completed.getByText(rice.name)).toHaveCSS('text-decoration-line', 'line-through')

    await page.getByRole('button', { name: `Complete ${milk.name}` }).click()
    await expect(page.getByText('Shopping list status updated.')).toBeVisible()
    await expect(page.getByRole('region', { name: 'Completed items' }).getByRole('listitem')).toHaveCount(2)
    await expectNoHorizontalScroll(page)
  })

  test('removes an item from its menu only', async ({ page }) => {
    await setup(page)
    await goTo(page, 'Shopping')
    const remove = page.getByRole('button', { name: `Remove ${milk.name} from shopping list` })
    const more = page.getByRole('button', { name: `More actions for ${milk.name}` })
    await expect(remove).toBeHidden()
    await expect(more).toHaveAttribute('aria-expanded', 'false')

    await more.click()
    await expect(more).toHaveAttribute('aria-expanded', 'true')
    await expect(remove).toBeVisible()
    await expectTouchTarget(remove)
    await page.keyboard.press('Escape')
    await expect(remove).toBeHidden()
    await expect(more).toBeFocused()

    await more.click()
    await remove.click()
    await expect(page.getByText('Item removed from the shopping list.')).toBeVisible()
    await expect(page.getByRole('region', { name: 'Needed items' }).getByText(milk.name)).toHaveCount(0)
  })

  test('keeps the add form at the top of the list', async ({ page }) => {
    await setup(page)
    await goTo(page, 'Shopping')
    const form = page.getByRole('button', { name: 'Add to list' })
    const firstItem = page.getByRole('region', { name: 'Needed items' }).getByRole('listitem').first()
    expect(await topOf(form)).toBeLessThan(await topOf(firstItem))
  })

  for (const [list, text] of [['slow', 'Loading shopping list...'], ['empty', 'No shopping list items yet.'], ['error', 'Could not load the shopping list.']] as const) {
    test(`shows the ${list} state`, async ({ page }) => {
      await setup(page, { list })
      await goTo(page, 'Shopping')
      await expect(page.getByText(text)).toBeVisible()
      await expectNoHorizontalScroll(page)
    })
  }
})

test.describe('US3: purchase registration on the phone', () => {
  test('Read receipt sits above the bar and focuses the receipt entry', async ({ page }) => {
    await setup(page)
    await goTo(page, 'Shopping')
    await expect(fab(page)).toBeVisible()
    await expectTouchTarget(fab(page))
    const fabBox = await fab(page).boundingBox()
    expect(fabBox!.y + fabBox!.height).toBeLessThanOrEqual(await topOf(bottomBar(page)))

    await fab(page).click()
    await expect(page.locator('#receipt-import')).toBeInViewport()
    await expect(page.getByRole('heading', { name: 'Import receipt' })).toBeFocused()
    expect(await page.evaluate(() => window.location.hash)).toBe('#shopping-list')
    await expect(navLink(page, 'Shopping')).toHaveAttribute('aria-current', 'page')
  })

  test('the last Shopping content ends above the floating button', async ({ page }) => {
    await setup(page)
    await goTo(page, 'Shopping')
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
    const lastPanel = page.locator('#purchases')
    const box = await lastPanel.boundingBox()
    expect(box!.y + box!.height).toBeLessThanOrEqual(await topOf(fab(page)))
  })

  test('hides Read receipt during the review and keeps the confirmation above the bar', async ({ page }) => {
    await setup(page)
    await goTo(page, 'Shopping')
    await page.getByLabel('Take photo').setInputFiles(qrImage)
    await expect(page.getByTestId('receipt-line')).toHaveCount(1)
    await expect(fab(page)).toBeHidden()
    const confirm = page.getByRole('button', { name: 'Confirm purchase' })
    await expectTouchTarget(confirm)
    await confirm.scrollIntoViewIfNeeded()
    const box = await confirm.boundingBox()
    expect(box!.y + box!.height).toBeLessThanOrEqual(await topOf(bottomBar(page)))
    await expectNoHorizontalScroll(page)
  })

  test('registers a two-item purchase with item cards and a numeric keyboard', async ({ page }) => {
    await setup(page)
    await goTo(page, 'Shopping')
    await page.getByLabel('Purchase date').fill('2026-12-10')
    await page.getByLabel('Purchase store').selectOption(store.id)
    await page.getByLabel('Purchase product 1').selectOption(milk.id)
    await page.getByLabel('Quantity 1').fill('2')
    await page.getByLabel('Unit price 1').fill('5,49')
    await page.getByRole('button', { name: 'Add item' }).click()
    await page.getByLabel('Purchase product 2').selectOption(rice.id)
    await page.getByLabel('Quantity 2').fill('1')

    const cards = page.locator('#register-purchase .purchase-item-card')
    await expect(cards).toHaveCount(2)
    for (let index = 0; index < 2; index++) {
      const card = cards.nth(index)
      await expect(card).toHaveCSS('border-top-style', 'solid')
      await expect(card.getByLabel(`Quantity ${index + 1}`)).toHaveAttribute('inputmode', 'decimal')
      await expect(card.getByLabel(`Unit price ${index + 1}`)).toHaveAttribute('inputmode', 'decimal')
      const box = await card.boundingBox()
      expect(box!.x + box!.width).toBeLessThanOrEqual(360)
    }

    const lastField = page.getByLabel('Unit price 2')
    await lastField.focus()
    await expect(lastField).toBeInViewport()
    const fieldBox = await lastField.boundingBox()
    expect(fieldBox!.y + fieldBox!.height).toBeLessThanOrEqual(await topOf(bottomBar(page)))
    await lastField.fill('24,90')

    const actions = page.locator('#register-purchase .form-actions')
    await expect(actions).toHaveCSS('flex-direction', 'column')
    await expectTouchTarget(page.getByRole('button', { name: 'Register purchase' }))
    await page.getByRole('button', { name: 'Register purchase' }).click()
    await expect(page.getByText('Purchase registered.')).toBeVisible()
    await expectNoHorizontalScroll(page)
  })

  test('shows Purchases as cards without horizontal scrolling', async ({ page }) => {
    await setup(page)
    await goTo(page, 'Shopping')
    const card = page.locator('#purchases').getByRole('listitem').filter({ hasText: purchase.id })
    await expect(card).toBeVisible()
    await expect(card).toContainText('2026-12-10')
    await expect(card).toContainText(store.name)
    await expect(card).toContainText(milk.name)
    const box = await card.boundingBox()
    expect(box!.x + box!.width).toBeLessThanOrEqual(360)
    await expectNoHorizontalScroll(page)
  })
})

test('no horizontal scrolling at 360 px on every area (SC-001)', async ({ page }) => {
  await setup(page)
  for (const name of ['Family', 'Shopping', 'Pantry', 'Markets']) {
    await goTo(page, name)
    await expectNoHorizontalScroll(page)
  }
})
