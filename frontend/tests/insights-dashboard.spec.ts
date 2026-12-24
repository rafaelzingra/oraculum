import { expect, test, type Page } from '@playwright/test'
import { withSummary } from './helpers'

// Feature 070: Análises como painel visual (API simulada, relógio fixo em 24 de dezembro de 2026).
const store = { id: '00000000-0000-4000-8000-000000000001', name: 'Market' }
const categories = ['meat_seafood', 'dairy_eggs_deli', 'produce', 'beverages', 'pantry_staples', 'snacks_sweets', 'cleaning']
const products = categories.map((category, index) => ({ id: `00000000-0000-4000-8000-0000000001${index}0`, name: `Product ${index + 1}`, category, unit: 'unidade' }))
let counter = 0

function purchase(date: string, items: [number, string][]) {
  counter++
  return withSummary({
    id: `00000000-0000-4000-8000-0000000009${String(counter).padStart(2, '0')}`, date, store,
    items: items.map(([product, unitPrice]) => ({ product: products[product], quantity: '1.000', unitPrice })),
  })
}

const month = (key: string, scale = 1) => [
  purchase(`${key}-03`, [[0, String(30 * scale)], [1, String(20 * scale)]]),
  purchase(`${key}-12`, [[2, String(10 * scale)], [3, String(8 * scale)], [4, String(6 * scale)]]),
  purchase(`${key}-20`, [[5, String(4 * scale)], [6, String(2 * scale)]]),
]
const history = [...month('2026-07'), ...month('2026-08'), ...month('2026-09'), ...month('2026-10'), ...month('2026-11'), ...month('2026-12', 2)]

async function open(page: Page, purchases: unknown[], options: { width?: number; height?: number; language?: 'en' | 'pt'; theme?: 'light' | 'dark'; now?: string } = {}) {
  const language = options.language ?? 'en'
  await page.clock.setFixedTime(new Date(options.now ?? '2026-12-24T12:00:00'))
  await page.setViewportSize({ width: options.width ?? 360, height: options.height ?? 740 })
  await page.addInitScript(([lang, theme]) => {
    window.localStorage.setItem('oraculum.language', lang)
    window.localStorage.setItem('oraculum.theme', theme)
  }, [language, options.theme ?? 'light'])
  await page.route('**/actuator/health', (route) => route.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (route) => route.fulfill({ json: { id: 'user', email: 'person@example.com', language } }))
  await page.route('**/families/me/**', (route) => route.fulfill({ json: [] }))
  await page.route('**/families/me', (route) => route.fulfill({ json: { id: 'family', name: 'Family' } }))
  await page.route('**/families/me/purchases', (route) => route.fulfill({ json: purchases }))
  await page.goto('/#insights')
  await expect(page.locator('.month-selector')).toBeVisible()
}

const card = (page: Page, title: string) => page.locator('.insight-card').filter({ has: page.locator('.insight-label', { hasText: new RegExp(`^${title}$`) }) })
const noScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)

test('360 px: month switch on one line and the four cards fit within 40% of the screen', async ({ page }) => {
  await open(page, history)
  const selector = await page.locator('.month-selector').boundingBox()
  const cards = await page.locator('.insight-cards').boundingBox()
  expect(selector!.height).toBeLessThanOrEqual(48)
  expect(selector!.height + (cards!.y - selector!.y - selector!.height) + cards!.height).toBeLessThanOrEqual(296)
  const [previous, name, next] = await Promise.all([
    page.getByRole('button', { name: 'Previous month' }).boundingBox(), page.locator('.month-selector strong').boundingBox(), page.getByRole('button', { name: 'Next month' }).boundingBox()])
  expect(new Set([previous!.y, name!.y + name!.height / 2 - previous!.height / 2, next!.y].map(Math.round)).size).toBeLessThanOrEqual(2)
  expect(Math.abs(previous!.y - next!.y)).toBeLessThan(1)
  expect(previous!.width).toBeGreaterThanOrEqual(44)
  expect(previous!.height).toBeGreaterThanOrEqual(44)
  const boxes = await page.locator('.insight-card').evaluateAll((elements) => elements.map((element) => element.getBoundingClientRect()).map(({ x, y }) => [Math.round(x), Math.round(y)]))
  expect(boxes).toHaveLength(4)
  expect(boxes[0][1]).toBe(boxes[1][1])
  expect(boxes[2][1]).toBe(boxes[3][1])
  expect(boxes[2][1]).toBeGreaterThan(boxes[0][1])
  expect(boxes[0][0]).toBe(boxes[2][0])
})

for (const width of [360, 768, 1440]) for (const theme of ['light', 'dark'] as const) for (const language of ['en', 'pt'] as const) {
  test(`no horizontal scroll at ${width} px, ${theme}, ${language}`, async ({ page }) => {
    await open(page, history, { width, theme, language })
    await expect(page.locator('.month-bars')).toBeVisible()
    expect(await noScroll(page)).toBe(true)
    const row = await page.locator('.month-selector').evaluate((element) => [...element.children].map((child) => Math.round(child.getBoundingClientRect().y + child.getBoundingClientRect().height / 2)))
    expect(Math.max(...row) - Math.min(...row)).toBeLessThanOrEqual(2)
    if (width >= 360) {
      const tops = await page.locator('.insight-card').evaluateAll((elements) => elements.map((element) => Math.round(element.getBoundingClientRect().y)))
      expect(new Set(tops).size).toBe(width >= 1024 ? 1 : 2)
    }
  })
}

test('open month shows the same-day comparison in the cards', async ({ page }) => {
  await open(page, history)
  await expect(page.locator('.month-selector strong')).toHaveText('December 2026')
  await expect(card(page, 'Spent in the month')).toContainText('R$ 160.00')
  await expect(card(page, 'Spent in the month')).toContainText('+100% vs 1 to 24 November')
  await expect(card(page, 'Purchases')).toContainText('3')
  await expect(card(page, 'Purchases')).toContainText('Same as the previous month.')
  await expect(card(page, 'Per purchase')).toContainText('R$ 53.33')
  await expect(card(page, 'Monthly average')).toContainText('R$ 80.00')
})

test('closed month compares whole months and the next button stops at the last month', async ({ page }) => {
  await open(page, history)
  await page.getByRole('button', { name: 'Previous month' }).click()
  await expect(card(page, 'Spent in the month')).toContainText('R$ 80.00')
  await expect(card(page, 'Spent in the month')).toContainText('Same as the previous month.')
  await page.getByRole('button', { name: 'Next month' }).click()
  await expect(page.getByRole('button', { name: 'Next month' })).toBeDisabled()
})

test('on December 31 the open month is compared with the 30 days of November', async ({ page }) => {
  await open(page, [...history, purchase('2026-12-31', [[0, '500.00']])], { now: '2026-12-31T12:00:00' })
  await expect(card(page, 'Spent in the month')).toContainText('vs 1 to 30 November')
  await expect(card(page, 'Purchases')).toContainText('Same as the previous month.')
})

test('previous month without purchases shows no percentage, and no history says so', async ({ page }) => {
  await open(page, month('2026-12'))
  await expect(card(page, 'Spent in the month')).toContainText('No purchases in the previous month.')
  await expect(card(page, 'Purchases')).toContainText('No purchases in the previous month.')
  await expect(card(page, 'Monthly average')).toContainText('No history yet.')
  await expect(page.locator('.month-bars')).toHaveCount(0)
})

test('the chart has six months, a dashed average line, texts and opens a month on tap', async ({ page }) => {
  await open(page, history)
  const bars = page.locator('.month-bar')
  await expect(bars).toHaveCount(6)
  await expect(bars.nth(5)).toHaveAttribute('aria-current', 'true')
  await expect(bars.nth(4)).toHaveAccessibleName('November 2026: R$ 80.00')
  await expect(bars.nth(5)).toHaveAccessibleName('December 2026: R$ 160.00')
  await expect(page.locator('.month-bar-value').nth(5)).toHaveText('160')
  await expect(page.locator('.month-average-line')).toBeVisible()
  await expect(page.getByText('Dashed line: monthly average, R$ 80.00.')).toBeVisible()
  const [line, tall, short] = await Promise.all([page.locator('.month-average-line').boundingBox(),
    bars.nth(5).locator('.month-bar-fill').boundingBox(), bars.nth(4).locator('.month-bar-fill').boundingBox()])
  expect(Math.abs(line!.y - short!.y)).toBeLessThanOrEqual(3)
  expect(tall!.height).toBeGreaterThan(short!.height * 1.9)
  await bars.nth(3).focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('.month-selector strong')).toHaveText('October 2026')
  await expect(bars.nth(5)).toHaveAttribute('aria-current', 'true')
  await expect(page.locator('.month-bar-value').nth(5)).toHaveText('80')
})

test('a zero month keeps a visible bar and its text', async ({ page }) => {
  await open(page, [...month('2026-09'), ...month('2026-11')])
  await expect(page.locator('.month-bar').nth(3)).toHaveAccessibleName('October 2026: R$ 0.00')
  expect((await page.locator('.month-bar-fill').nth(3).boundingBox())!.height).toBeGreaterThan(2)
})

test('shows five categories first and the rest behind See the other categories', async ({ page }) => {
  await open(page, history)
  const panel = page.locator('.panel').filter({ has: page.getByRole('heading', { name: 'Where the money went' }) })
  await expect(panel.getByRole('listitem')).toHaveCount(5)
  await expect(panel.getByRole('listitem').first()).toContainText('Meat & Seafood')
  await expect(panel.getByRole('listitem').first()).toContainText('+R$ 30.00 vs 1 to 24 November')
  const more = panel.getByRole('button', { name: /See the other 2 categories/ })
  await expect(more).toHaveAttribute('aria-expanded', 'false')
  await more.click()
  await expect(panel.getByRole('listitem')).toHaveCount(7)
  await expect(panel.getByRole('button', { name: 'See less' })).toHaveAttribute('aria-expanded', 'true')
})

test('markets show the count and the average per purchase; the products toggle sorts by count or spend', async ({ page }) => {
  await open(page, history)
  await expect(page.locator('.panel').filter({ has: page.getByRole('heading', { name: 'Markets' }) })).toContainText('3 purchases · R$ 53.33 per purchase')
  const panel = page.locator('.panel').filter({ has: page.getByRole('heading', { name: 'Products of the month' }) })
  await expect(panel.getByRole('button', { name: 'Most bought' })).toHaveAttribute('aria-pressed', 'true')
  await expect(panel.getByRole('listitem')).toHaveCount(5)
  await expect(panel.getByRole('listitem').first()).toContainText('Product 1')
  await expect(panel.getByRole('listitem').first()).toContainText('1 purchase')
  await panel.getByRole('button', { name: 'Biggest spend' }).click()
  await expect(panel.getByRole('button', { name: 'Biggest spend' })).toHaveAttribute('aria-pressed', 'true')
  await expect(panel.getByRole('button', { name: 'Most bought' })).toHaveAttribute('aria-pressed', 'false')
  await expect(panel.getByRole('listitem').first()).toContainText('R$ 60.00')
})

test('lists what is above the usual', async ({ page }) => {
  const rows = [...month('2026-10'), ...month('2026-11'), purchase('2026-12-05', [[0, '30.00'], [0, '30.00'], [0, '30.00']])]
  await open(page, rows)
  const panel = page.locator('.panel').filter({ has: page.getByRole('heading', { name: 'Above your usual' }) })
  await expect(panel).toContainText('Product 1')
  await expect(panel).toContainText('3 unidade, usually 1')
})

test('a month without purchases shows zeros, a message and no lists', async ({ page }) => {
  await open(page, [...month('2026-09'), ...month('2026-10')], { now: '2026-12-24T12:00:00' })
  await expect(card(page, 'Spent in the month')).toContainText('R$ 0.00')
  await expect(card(page, 'Purchases')).toContainText('0')
  await expect(page.getByText('No purchases in this month.')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Where the money went' })).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Markets' })).toHaveCount(0)
})

test('the Dashboard and Insights show the same variation for the same purchases', async ({ page }) => {
  await open(page, history)
  const insights = await card(page, 'Spent in the month').innerText()
  await page.goto('/#dashboard')
  const dashboard = page.locator('.stat-card', { hasText: 'Spent this month' })
  await expect(dashboard).toContainText('R$ 160.00')
  await expect(dashboard).toContainText('+100% vs 1 to 24 November')
  expect(insights).toContain('+100% vs 1 to 24 November')
})

test('Portuguese names the arrows and keeps the language when switching', async ({ page }) => {
  await open(page, history, { language: 'pt' })
  await expect(page.getByRole('button', { name: 'Mês anterior' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Próximo mês' })).toBeDisabled()
  await expect(card(page, 'Gasto no mês')).toContainText('+100% em relação a 1 a 24 de novembro')
  await page.getByRole('button', { name: 'Mês anterior' }).click()
  await page.locator('.language-switch__button').click()
  await expect(page.locator('.month-selector strong')).toHaveText('November 2026')
})
