import { expect, test, type Page } from '@playwright/test'
import { openShopping, withSummary } from './helpers'

// Feature 045: cabeçalho sem busca e Settings, logo como link, avatar com "Sair" e compras recolhidas (mocks).
const milk = { id: '00000000-0000-4000-8000-000000000001', name: 'Milk', category: 'pantry_staples', unit: 'litro' }
const market = { id: '00000000-0000-4000-8000-000000000002', name: 'Market' }
const purchase = (n: number, date: string) => withSummary({
  id: `00000000-0000-4000-8000-0000000001${String(n).padStart(2, '0')}`, date, store: market,
  items: [{ product: milk, quantity: '1.000', unitPrice: '2.50' }],
})

type Options = { family?: boolean; signOutStatus?: number; purchases?: ReturnType<typeof purchase>[]; width?: number; language?: 'en' | 'pt' }

async function setup(page: Page, options: Options = {}) {
  const family = options.family ?? true
  const language = options.language ?? 'en'
  let signedIn = true
  await page.setViewportSize({ width: options.width ?? 360, height: 800 })
  await page.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (r) => signedIn ? r.fulfill({ json: { id: 'user', email: 'person@example.com', language } }) : r.fulfill({ status: 401, json: {} }))
  await page.route('**/auth/expire-cookie', (r) => {
    if ((options.signOutStatus ?? 204) === 204) signedIn = false
    return r.fulfill({ status: options.signOutStatus ?? 204 })
  })
  await page.route('**/families/me', (r) => family ? r.fulfill({ json: { id: 'family', name: 'Family' } }) : r.fulfill({ status: 404, json: {} }))
  await page.route('**/families/me/members', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/products', (r) => r.fulfill({ json: [milk] }))
  await page.route('**/families/me/stores', (r) => r.fulfill({ json: [market] }))
  await page.route('**/families/me/shopping-list/suggestions', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list', (r) => r.fulfill({ json: [] }))
  const stored = [...(options.purchases ?? [])]
  await page.route('**/families/me/purchases', (r) => r.fulfill({ json: stored }))
  await page.route('**/families/me/purchases/*', (r) => {
    const id = r.request().url().split('/').pop()
    const current = stored.find((p) => p.id === id)
    return current ? r.fulfill({ json: current }) : r.fulfill({ status: 404, json: {} })
  })
  await page.goto('/')
}

const noHorizontalScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)

test.describe('US1 — header', () => {
  for (const width of [360, 1280]) {
    test(`has no search and no Settings, and the logo goes home (${width}px)`, async ({ page }) => {
      await setup(page, { width })
      await expect(page.getByRole('search')).toHaveCount(0)
      await expect(page.getByText('Settings', { exact: true })).toHaveCount(0)
      await page.goto('/#pantry')
      const logo = page.getByRole('link', { name: 'Go to home' }).filter({ visible: true }).first()
      await logo.click()
      await expect(page).toHaveURL(/#dashboard$/)
      expect(await noHorizontalScroll(page)).toBe(true)
    })
  }

  test('header and avatar menu fit at 360px in Portuguese', async ({ page }) => {
    await setup(page, { language: 'pt' })
    const logo = page.getByRole('link', { name: 'Ir para o início' }).filter({ visible: true }).first()
    await expect(logo).toBeVisible()
    await page.locator('.profile-menu summary').click()
    const out = page.getByRole('button', { name: 'Sair', exact: true })
    await expect(out).toBeVisible()
    expect((await out.boundingBox())!.height).toBeGreaterThanOrEqual(44)
    expect(await noHorizontalScroll(page)).toBe(true)
  })

  test('without a family the logo goes to Family', async ({ page }) => {
    await setup(page, { family: false })
    await page.goto('/#markets')
    await page.getByRole('link', { name: 'Go to home' }).filter({ visible: true }).first().click()
    await expect(page).toHaveURL(/#settings\/family$/)
  })
})

test.describe('US2 — avatar and sign out', () => {
  test('shows only the initial, opens the menu with the email, closes on Esc and outside click', async ({ page }) => {
    await setup(page)
    const summary = page.locator('.profile-menu summary')
    await expect(summary).toHaveText('P')
    await expect(page.locator('.profile-menu .profile-email')).toBeHidden()
    const box = (await summary.boundingBox())!
    expect(box.height).toBeGreaterThanOrEqual(44)
    expect(box.width).toBeGreaterThanOrEqual(44)
    await summary.click()
    await expect(page.locator('.profile-email')).toHaveText('person@example.com')
    const out = (await page.getByRole('button', { name: 'Sign out' }).boundingBox())!
    expect(out.height).toBeGreaterThanOrEqual(44)
    await page.keyboard.press('Escape')
    await expect(page.locator('.profile-menu')).not.toHaveAttribute('open', '')
    await summary.click()
    await expect(page.locator('.profile-menu')).toHaveAttribute('open', '')
    await page.locator('.application-content').click({ position: { x: 5, y: 5 } })
    await expect(page.locator('.profile-menu')).not.toHaveAttribute('open', '')
    expect(await noHorizontalScroll(page)).toBe(true)
  })

  test('Sign out returns to the login without any notice', async ({ page }) => {
    await setup(page)
    await page.locator('.profile-menu summary').click()
    const request = page.waitForRequest((r) => r.url().endsWith('/auth/expire-cookie') && r.method() === 'POST')
    await page.getByRole('button', { name: 'Sign out' }).click()
    await request
    await expect(page.locator('[data-layout="public"]')).toBeVisible()
    await expect(page.getByRole('alert')).toHaveCount(0)
    await expect(page.getByText(/cookie/i)).toHaveCount(0)
  })

  test('a failed sign out keeps the session and shows a notice', async ({ page }) => {
    await setup(page, { signOutStatus: 500 })
    await page.locator('.profile-menu summary').click()
    await page.getByRole('button', { name: 'Sign out' }).click()
    await expect(page.getByText('Could not sign out.')).toBeVisible()
    await expect(page.locator('[data-layout="application"]')).toBeVisible()
  })
})

test.describe('US3 — collapsed purchases', () => {
  test('opens and collapses purchases and blocks collapsing while confirming a deletion', async ({ page }) => {
    const purchases = [purchase(1, '2026-01-02'), purchase(2, '2026-01-01')]
    await setup(page, { purchases })
    await openShopping(page, 'Purchase history')
    const summaries = page.locator('#purchases .purchase-summary')
    await expect(summaries).toHaveCount(2)
    await expect(page.getByText('Milk —')).toHaveCount(0)
    await expect(page.getByRole('button', { name: /^Edit purchase/ })).toHaveCount(0)
    expect((await summaries.first().boundingBox())!.height).toBeGreaterThanOrEqual(44)
    await expect(summaries.first()).toHaveAttribute('aria-expanded', 'false')
    await summaries.first().click()
    await expect(summaries.first()).toHaveAttribute('aria-expanded', 'true')
    await expect(page.getByText('Milk —')).toHaveCount(1)
    await summaries.nth(1).click()
    await expect(page.getByText('Milk —')).toHaveCount(2)
    await page.getByRole('button', { name: /^Delete purchase 01\/02/ }).click()
    await expect(page.getByText('Delete this purchase?')).toBeVisible()
    await expect(summaries.first()).toBeDisabled()
    await page.getByRole('button', { name: /^Keep purchase/ }).click()
    await summaries.first().click()
    await expect(page.getByText('Milk —')).toHaveCount(1)
    expect(await noHorizontalScroll(page)).toBe(true)
  })

  test('keeps an open purchase open when another is edited, and the notice stays visible when collapsed', async ({ page }) => {
    const purchases = [purchase(1, '2026-01-02'), purchase(2, '2026-01-01')]
    await setup(page, { purchases })
    await openShopping(page, 'Purchase history')
    const summaries = page.locator('#purchases .purchase-summary')
    await summaries.first().click()
    await summaries.nth(1).click()
    await expect(page.getByText('Milk —')).toHaveCount(2)
    await page.getByRole('button', { name: /^Edit purchase 01\/01/ }).click()
    await page.getByRole('button', { name: 'Save purchase changes' }).click()
    await expect(page.getByText('Purchase updated.')).toBeVisible()
    await expect(summaries.first()).toHaveAttribute('aria-expanded', 'true')
    await expect(summaries.nth(1)).toHaveAttribute('aria-expanded', 'true')
    // O aviso do item fica fora do bloco de detalhes: continua visível com a compra recolhida.
    await summaries.nth(1).click()
    await expect(summaries.nth(1)).toHaveAttribute('aria-expanded', 'false')
    await expect(page.getByText('Purchase updated.')).toBeVisible()
    await expect(summaries.first()).toHaveAttribute('aria-expanded', 'true')
  })

  test('collapses everything when the page changes', async ({ page }) => {
    const purchases = Array.from({ length: 25 }, (_, i) => purchase(i + 1, `2026-02-${String(25 - i).padStart(2, '0')}`))
    await setup(page, { purchases })
    await openShopping(page, 'Purchase history')
    const list = page.locator('#purchases')
    await list.locator('.purchase-summary').first().click()
    await expect(page.getByText('Milk —')).toHaveCount(1)
    await list.getByRole('button', { name: 'Next page' }).first().click()
    await expect(page.getByText('Milk —')).toHaveCount(0)
    await list.getByRole('button', { name: 'Previous page' }).first().click()
    await expect(page.getByText('Milk —')).toHaveCount(0)
  })
})
