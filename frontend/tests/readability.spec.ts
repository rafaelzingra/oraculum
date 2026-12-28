import { expect, test, type Page } from '@playwright/test'
import { dayDialog, openBills, openDay, setupCalendar, type MockEvent } from './calendar-support'
import { applyLanguage } from '../src/i18n/currentLanguage'
import { productUnits, unitLabel } from '../src/types/product'

// Feature 083: contraste medido nos estilos renderizados, fonte dos selects e letra aumentada.
const dentist: MockEvent = {
  id: 'e1', title: 'Dentist', allDay: false, start: '2026-12-15T10:00:00-03:00', end: '2026-12-15T11:00:00-03:00',
  description: '', done: false,
}

type Rgba = [number, number, number, number]

/** Cor computada do elemento e fundo real (primeiro ancestral com fundo opaco), em razão de contraste. */
async function contrast(page: Page, selector: string, options: { pseudo?: string; nth?: number } = {}): Promise<number> {
  return page.evaluate(([sel, pseudo, nth]) => {
    const parse = (value: string): Rgba => {
      const m = value.match(/[\d.]+/g)!.map(Number)
      return [m[0], m[1], m[2], m[3] ?? 1]
    }
    type Rgba = [number, number, number, number]
    const lum = ([r, g, b]: Rgba) => {
      const [x, y, z] = [r, g, b].map((v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 })
      return 0.2126 * x + 0.7152 * y + 0.0722 * z
    }
    const el = document.querySelectorAll(sel as string)[nth as number]
    const fg = parse(getComputedStyle(el, (pseudo as string) || null).color)
    let bg: Rgba = [255, 255, 255, 1]
    for (let node: Element | null = el; node; node = node.parentElement) {
      const color = parse(getComputedStyle(node).backgroundColor)
      if (color[3] === 1) { bg = color; break }
    }
    const [a, b] = [lum(fg), lum(bg)]
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
  }, [selector, options.pseudo ?? '', options.nth ?? 0] as const)
}

for (const theme of ['light', 'dark'] as const) {
  test.describe(`rendered contrast, ${theme} theme`, () => {
    test.beforeEach(async ({ page }) => {
      await page.addInitScript((value) => window.localStorage.setItem('oraculum.theme', value), theme)
    })

    test('event time on the lilac and the neighbor-month day are at least 4.5:1 and discreet', async ({ page }) => {
      await setupCalendar(page, { events: { '2026-11-29': [dentist] }, bills: [{ id: 'b1', name: 'Rent', dueDay: 15 }] })
      await page.goto('/#calendar')
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme)
      const outside = page.locator('.calendar-day--outside').first()
      await expect(outside).toBeVisible()
      expect(await outside.evaluate((el) => getComputedStyle(el).opacity)).toBe('1')
      expect(await contrast(page, '.calendar-day--outside')).toBeGreaterThanOrEqual(4.5)
      await openDay(page, '15 December 2026')
      await expect(dayDialog(page).locator('.calendar-event-time').first()).toBeVisible()
      const count = await page.locator('.calendar-event-time').count()
      for (let nth = 0; nth < count; nth += 1) expect(await contrast(page, '.calendar-event-time', { nth })).toBeGreaterThanOrEqual(4.5)
      // Vencimento: o rótulo da conta na janela do dia e o texto "vence dia N" na lista de Contas.
      await expect(dayDialog(page).locator('.calendar-bill .calendar-event-time')).toBeVisible()
      expect(await contrast(page, '.calendar-bill .calendar-event-time')).toBeGreaterThanOrEqual(4.5)
      await page.keyboard.press('Escape')
      await openBills(page)
      await expect(page.locator('.calendar-bills .calendar-bill > span')).toBeVisible()
      expect(await contrast(page, '.calendar-bills .calendar-bill > span')).toBeGreaterThanOrEqual(4.5)
    })

    test('select uses the body font and the placeholder is at least 4.5:1', async ({ page }) => {
      await setupCalendar(page)
      await page.route('**/families/me/products', (r) => r.fulfill({ json: [{ id: '10000000-0000-4000-8000-000000000001', name: 'Milk', category: 'other', unit: 'litro' }] }))
      await page.goto('/#shopping-list/list')
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme)
      const box = page.getByRole('combobox', { name: 'Product', exact: true })
      await expect(box).toBeVisible()
      await expect(box).toHaveAttribute('placeholder', /.+/)
      expect(await contrast(page, 'input[role="combobox"]', { pseudo: '::placeholder' })).toBeGreaterThanOrEqual(4.5)
      await page.goto('/#settings/products')
      await page.getByRole('button', { name: 'Add product' }).click()
      const select = page.locator('select').first()
      await expect(select).toBeVisible()
      const [selectFont, bodyFont] = await Promise.all([
        select.evaluate((el) => getComputedStyle(el).fontFamily),
        page.evaluate(() => getComputedStyle(document.body).fontFamily),
      ])
      expect(selectFont).toBe(bodyFont)
    })
  })
}

// T002: letra aumentada a 360 px.
const sections: [string, string][] = [
  ['#dashboard', 'Good'], ['#shopping-list', 'Shopping'], ['#insights', 'Insights'], ['#recipes', 'Recipes'],
  ['#calendar', 'Calendar'], ['#pantry', 'Pantry'], ['#settings/products', 'Settings'],
]

async function zoomed(page: Page, percent: number, hash: string, title: string) {
  await setupCalendar(page)
  await page.addInitScript((value) => window.localStorage.setItem('oraculum.language', value), 'en')
  await page.goto(`/${hash}`)
  await page.addStyleTag({ content: `html { font-size: ${percent}% !important; }` })
  await expect(page.locator('.topbar')).toBeVisible()
  expect(page.url().endsWith(hash)).toBe(true)
  await expect(page.locator('main h1').first()).toContainText(title)
}

for (const [hash, title] of [sections[0], sections[1], sections[4]]) test(`at 130% ${hash} the brand is not covered and the bottom bar labels are whole`, async ({ page }) => {
  await zoomed(page, 130, hash, title)
  const logo = (await page.locator('.topbar-brand .oraculum-logo').boundingBox())!
  const actions = (await page.locator('.topbar-actions').boundingBox())!
  expect(logo.x + logo.width <= actions.x + 0.5 || logo.y + logo.height <= actions.y + 0.5).toBe(true)
  const brandCut = await page.locator('.topbar-brand').evaluate((el) => el.scrollWidth <= el.clientWidth)
  expect(brandCut).toBe(true)
  for (const link of await page.locator('.sidebar nav a').all()) {
    const whole = await link.evaluate((el) => el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= el.clientHeight + 1)
    expect(whole, await link.innerText()).toBe(true)
  }
  const bar = (await page.locator('.sidebar').boundingBox())!
  expect(bar.y + bar.height).toBeLessThanOrEqual(page.viewportSize()!.height)
})

for (const [hash, title] of sections) {
  test(`at 200% ${hash} does not scroll sideways`, async ({ page }) => {
    await zoomed(page, 200, hash, title)
    await page.waitForTimeout(300)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  })
}

// T003: rótulo curto da unidade, só na tela.
test('unitLabel gives the short label in pt and en and keeps unknown units as they came', () => {
  const expected = { pt: ['un.', 'g', 'kg', 'ml', 'L'], en: ['ea', 'g', 'kg', 'ml', 'L'] }
  for (const language of ['pt', 'en'] as const) {
    applyLanguage(language)
    expect(productUnits.map(unitLabel)).toEqual(expected[language])
    expect(unitLabel('caixa')).toBe('caixa')
    expect(unitLabel('')).toBe('')
  }
  applyLanguage('en')
})
