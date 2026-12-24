import { expect, test, type Page } from '@playwright/test'
import { applyLanguage } from '../src/i18n/currentLanguage'
import { translate } from '../src/i18n/translate'

// Feature 069: aba Produtos em Configurações e faixa de abas rolável (API simulada).
type Options = { admin?: boolean; family?: boolean; width?: number; hash?: string }

const rice = { id: '00000000-0000-4000-8000-000000000001', name: 'Rice', category: 'pantry_staples', unit: 'quilograma' }

async function open(page: Page, options: Options = {}) {
  await page.setViewportSize({ width: options.width ?? 1440, height: 900 })
  await page.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (r) => r.fulfill({ json: { id: 'user', email: 'person@example.com', admin: options.admin ?? false } }))
  await page.route('**/families/me/**', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/products', (r) => r.fulfill({ json: [rice] }))
  await page.route('**/families/me', (r) => options.family === false
    ? r.fulfill({ status: 404, json: { code: 'FAMILY_NOT_FOUND' } })
    : r.fulfill({ json: { id: 'family', name: 'Family' } }))
  await page.route('**/admin/overview', (r) => r.fulfill({ status: 500, json: { message: 'error' } }))
  await page.goto(options.hash ?? '/#settings/products')
}

const tabs = (page: Page) => page.getByRole('tab')

test('the tabs follow the order Family, Products, Markets, Infrastructure', async ({ page }) => {
  await open(page, { admin: true })
  await expect(tabs(page)).toHaveText(['Family', 'Products', 'Markets', 'Infrastructure'])
})

test('a non admin has three tabs and without a family only Family', async ({ page }) => {
  await open(page)
  await expect(tabs(page)).toHaveText(['Family', 'Products', 'Markets'])
})

test('without a family #settings/products falls back to Family', async ({ page }) => {
  await open(page, { family: false })
  await expect(tabs(page)).toHaveText(['Family'])
  await expect(page).toHaveURL(/#settings\/family$/)
})

test('the Products tab lists the catalog and offers the product form', async ({ page }) => {
  await open(page)
  await expect(page.getByRole('tab', { name: 'Products', exact: true })).toHaveAttribute('aria-selected', 'true')
  await expect(page.getByRole('heading', { name: 'Products', level: 2 })).toBeVisible()
  await expect(page.getByRole('button', { name: /^Rice/ })).toBeVisible()
  await page.getByRole('button', { name: 'Add product' }).click()
  await expect(page.getByLabel('Product name')).toBeVisible()
})

test('the old Shopping address opens the tab and swaps the hash', async ({ page }) => {
  await open(page, { hash: '/#shopping-list/products' })
  await expect(page.getByRole('tab', { name: 'Products', exact: true })).toHaveAttribute('aria-selected', 'true')
  await expect(page).toHaveURL(/#settings\/products$/)
})

test('the Shopping menu has four options, two by two at 360 px', async ({ page }) => {
  await open(page, { width: 360, hash: '/#shopping-list' })
  const links = page.getByRole('navigation', { name: 'Shopping sections' }).getByRole('link')
  await expect(links).toHaveCount(4)
  const boxes = await links.evaluateAll((items) => items.map((item) => { const r = item.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y) } }))
  expect(new Set(boxes.map((b) => b.x)).size).toBe(2)
  expect(new Set(boxes.map((b) => b.y)).size).toBe(2)
})

for (const language of ['pt', 'en'] as const) {
  test(`the tab strip scrolls at 360 px with admin in ${language}, the page does not, and the current tab stays visible`, async ({ page }) => {
    await page.addInitScript((value) => localStorage.setItem('oraculum.language', value), language)
    await open(page, { admin: true, width: 360, hash: '/#settings/family' })
    const list = page.getByRole('tablist')
    await expect(tabs(page)).toHaveCount(4)
    expect(await list.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    for (const item of await tabs(page).all()) expect((await item.boundingBox())!.height).toBeGreaterThanOrEqual(44)
    const inView = async () => page.getByRole('tab', { selected: true }).evaluate((el) => {
      const a = el.getBoundingClientRect(); const b = el.parentElement!.getBoundingClientRect()
      return a.left >= b.left - 1 && a.right <= b.right + 1
    })
    await page.getByRole('tab').first().focus()
    await page.keyboard.press('End')
    await expect.poll(inView).toBe(true)
    await expect.poll(() => list.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0)
    await page.keyboard.press('ArrowLeft')
    await expect.poll(inView).toBe(true)
    await page.keyboard.press('Home')
    await expect.poll(inView).toBe(true)
    await expect.poll(() => list.evaluate((el) => el.scrollLeft)).toBe(0)
  })
}

test('the message about the unavailable product selection points to Products in Settings', () => {
  applyLanguage('en')
  expect(translate('purchase.selection_unavailable')).toContain('Products in Settings')
  applyLanguage('pt')
  expect(translate('purchase.selection_unavailable')).toContain('Produtos em Configurações')
  applyLanguage('en')
})
