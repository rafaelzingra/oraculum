import { expect, test, type Locator, type Page } from '@playwright/test'
import { chooseProduct, goToShoppingTile, withSummary } from './helpers'

// Feature 021: experiência mobile a 360 px (Spec, US1 a US3, SC-001 a SC-004).
test.use({ viewport: { width: 360, height: 740 } })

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
  await page.goto('/#family')
}

const navigation = (page: Page) => page.getByRole('navigation', { name: 'Main navigation' })
const navLink = (page: Page, name: string) => navigation(page).getByRole('link', { name, exact: true })

async function goTo(page: Page, name: string) {
  await navLink(page, name).click()
  const heading = name === 'Dashboard' ? { level: 1, name: /^Good (morning|afternoon|evening)/ } : { level: 1, name }
  await expect(page.getByRole('heading', heading)).toBeInViewport()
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
    await expect(page.getByRole('search')).toHaveCount(0)
    await expect(page.getByRole('button', { name: /^Notifications, / })).toBeVisible()
    await expectTouchTarget(page.getByRole('button', { name: /^Notifications, / }))
    await expect(page.locator('.topbar').getByRole('img', { name: 'Oraculum' })).toBeVisible()
    await expect(page.locator('.profile-menu summary')).toBeVisible()

    for (const name of ['Dashboard', 'Shopping', 'Pantry', 'Settings']) {
      await expect(navLink(page, name)).toBeVisible()
      if (name === 'Settings') await expect(navLink(page, name)).toBeInViewport()
      await expectTouchTarget(navLink(page, name))
    }
    await expect(navigation(page).getByRole('link', { name: 'Family members' })).toHaveCount(0)
    await expect(navLink(page, 'Settings')).toHaveAttribute('aria-current', 'page')

    const barTop = await topOf(bottomBar(page))
    expect(barTop).toBeGreaterThan(600)
    await expectNoHorizontalScroll(page)
  })

  test('opens each area at the top with one tap', async ({ page }) => {
    await setup(page)
    await goTo(page, 'Shopping')
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
    for (const name of ['Pantry', 'Settings', 'Shopping']) {
      await navLink(page, name).click()
      await expect(page.getByRole('heading', { name, level: 1 })).toBeInViewport()
      await expect(navLink(page, name)).toHaveAttribute('aria-current', 'page')
      expect(await page.evaluate(() => window.scrollY)).toBe(0)
    }
  })

  test('keeps the desktop shell above 720 px', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await setup(page)
    await expect(page.locator('.sidebar .brand')).toBeVisible()
    await expect(page.getByRole('search')).toHaveCount(0)
    await expect(page.locator('.topbar-brand')).toBeHidden()
    const sidebar = await bottomBar(page).boundingBox()
    expect(sidebar!.x).toBe(16)
    expect(sidebar!.height).toBeGreaterThan(700)
    await goTo(page, 'Shopping')
    await goToShoppingTile(page, 'Shopping list')
    await expect(fab(page)).toBeHidden()
    const remove = page.getByRole('button', { name: `Remove ${milk.name} from shopping list` })
    await expect(remove).toBeHidden()
    await page.getByRole('button', { name: milk.name, exact: true }).click()
    await expect(remove).toBeVisible()
  })
})

// Features 060 e 061: a barra inferior rola; cada destino mede 72 px, com fonte de 11 px, sem cortar o rótulo.
for (const language of ['pt', 'en']) {
  for (const admin of [false, true]) {
    test(`the bottom bar scrolls and its labels fit in ${language}${admin ? ' with the admin item' : ''}`, async ({ page }) => {
      await page.addInitScript((value) => localStorage.setItem('oraculum.language', value), language)
      await setup(page)
      if (admin) {
        await page.route('**/auth/me', (r) => r.fulfill({ json: { id: 'user', email: 'person@example.com', admin: true } }))
        await page.reload()
      }
      const nav = page.locator('.sidebar nav')
      const links = nav.locator('a')
      await expect(links).toHaveCount(7)
      await page.evaluate(() => document.fonts.ready)
      const sizes = await links.evaluateAll((items) => items.map((item) => ({
        width: item.getBoundingClientRect().width, font: getComputedStyle(item).fontSize, fits: item.scrollWidth <= item.clientWidth,
      })))
      for (const size of sizes) {
        expect(size.width).toBe(72)
        expect(size.font).toBe('11px')
        expect(size.fits).toBe(true)
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
      await nav.evaluate((element) => { element.scrollLeft = 0 })
      await expect(nav).toHaveClass(/nav--more-end/)
      await expect(nav).not.toHaveClass(/nav--more-start/)
      await nav.evaluate((element) => { element.scrollLeft = element.scrollWidth })
      await expect(nav).toHaveClass(/nav--more-start/)
      await expect(nav).not.toHaveClass(/nav--more-end/)
      const last = await links.last().boundingBox()
      expect(last!.x + last!.width).toBeLessThanOrEqual(360)
      expect(last!.x).toBeGreaterThanOrEqual(0)
    })
  }
}

test('with reduced motion the current destination is in view at once', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await setup(page)
  await page.route('**/auth/me', (r) => r.fulfill({ json: { id: 'user', email: 'person@example.com', admin: true } }))
  await page.reload()
  await page.evaluate(() => { window.location.hash = '#settings/infrastructure' })
  const current = page.locator('.sidebar nav a[aria-current="page"]')
  await expect(current).toHaveAttribute('href', '#settings/family')
  await expect.poll(async () => (await current.boundingBox())!.x + 72, { timeout: 500, intervals: [50] }).toBeLessThanOrEqual(360)
})

test('the bottom bar shows the current destination', async ({ page }) => {
  await setup(page)
  await page.route('**/auth/me', (r) => r.fulfill({ json: { id: 'user', email: 'person@example.com', admin: true } }))
  await page.reload()
  const current = page.locator('.sidebar nav a[aria-current="page"]')
  await expect(current).toBeVisible()
  for (const [hash, href] of [['#calendar', '#calendar'], ['#settings/infrastructure', '#settings/family']]) {
    await page.evaluate((value) => { window.location.hash = value }, hash)
    await expect(current).toHaveAttribute('href', href)
    await expect.poll(async () => {
      const box = await current.boundingBox()
      return box !== null && box.x >= 0 && box.x + box.width <= 360
    }).toBe(true)
  }
})

test.describe('US3: purchase registration on the phone', () => {
  test('registers a two-item purchase with item cards and a numeric keyboard', async ({ page }) => {
    await setup(page)
    await goTo(page, 'Shopping')
    await goToShoppingTile(page, 'Manual purchase')
    await page.getByLabel('Purchase date').fill('2026-12-10')
    await page.getByLabel('Purchase store').selectOption(store.id)
    await chooseProduct(page.getByLabel('Purchase product 1'), 'Leite integral')
    await page.getByLabel('Quantity 1').fill('2')
    await page.getByLabel('Unit price 1').fill('5,49')
    await page.getByRole('button', { name: 'Add item' }).click()
    await chooseProduct(page.getByLabel('Purchase product 2'), 'Rice')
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
})

test('no horizontal scrolling at 360 px on every area (SC-001)', async ({ page }) => {
  await setup(page)
  for (const name of ['Dashboard', 'Settings', 'Shopping', 'Pantry']) {
    await goTo(page, name)
    await expectNoHorizontalScroll(page)
  }
})
