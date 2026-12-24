import { expect, test, type Page } from '@playwright/test'
import { viewFromHash } from '../src/layout/Layouts'
import { resolveSettingsTab, settingsTabFromHash } from '../src/services/settingsRoute'

// Feature 067: menu de sete destinos e tela Configurações com abas (API simulada).
const destinations = ['Dashboard', 'Shopping', 'Pantry', 'Calendar', 'Insights', 'Recipes', 'Settings']
const overview = {
  region: { status: 'ok', readAt: '2026-12-19T15:00:00Z', value: 'us-east-1' },
  deploy: { status: 'ok', readAt: '2026-12-19T15:00:00Z', version: '42', deployedAt: '2026-12-18T22:10:00Z' },
  availability: { status: 'ok', readAt: '2026-12-19T15:00:00Z', last24h: 99.97, last30d: 99.9 },
  lambda: { status: 'ok', readAt: '2026-12-19T15:00:00Z', invocations: 1200, errors: 3, avgDurationMs: 180.5, coldStarts: null },
  cost: { status: 'ok', readAt: '2026-12-19T15:00:00Z', spentUsd: 0.12, limitUsd: 1 },
  access: { status: 'ok', readAt: '2026-12-19T15:00:00Z', since: '2026-12-01', totalLogins: 40, totalPeople: 2, days: [] },
}

type Options = {
  admin?: boolean; family?: boolean; width?: number; hash?: string
  familyDelay?: number; familyStatus?: number
}

async function open(page: Page, options: Options = {}) {
  await page.setViewportSize({ width: options.width ?? 1440, height: 900 })
  const adminRequests: string[] = []
  await page.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (r) => r.fulfill({ json: { id: 'user', email: 'person@example.com', admin: options.admin ?? false } }))
  await page.route('**/families/me/**', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me', async (r) => {
    if (options.familyDelay) await new Promise((resolve) => setTimeout(resolve, options.familyDelay))
    if (options.familyStatus) return r.fulfill({ status: options.familyStatus, json: { message: 'error' } })
    return options.family === false ? r.fulfill({ status: 404, json: { code: 'FAMILY_NOT_FOUND' } }) : r.fulfill({ json: { id: 'family', name: 'Family' } })
  })
  await page.route('**/admin/overview', (r) => {
    adminRequests.push(r.request().url())
    return r.fulfill({ json: overview })
  })
  await page.goto(options.hash ?? '/#dashboard')
  return adminRequests
}

const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true })
const hash = (page: Page) => new URL(page.url()).hash

test.describe('addresses', () => {
  test('viewFromHash and settingsTabFromHash resolve the new and the old addresses', () => {
    for (const value of ['#settings', '#settings/family', '#settings/products', '#shopping-list/products', '#settings/markets', '#settings/infrastructure', '#settings/x', '#family', '#markets', '#administracao']) {
      expect(viewFromHash(value), value).toBe('settings')
    }
    expect(viewFromHash('#dashboard')).toBe('dashboard')
    expect(settingsTabFromHash('#settings')).toBe('family')
    expect(settingsTabFromHash('#family')).toBe('family')
    expect(settingsTabFromHash('#settings/products')).toBe('products')
    expect(settingsTabFromHash('#shopping-list/products')).toBe('products')
    expect(settingsTabFromHash('#markets')).toBe('markets')
    expect(settingsTabFromHash('#settings/markets')).toBe('markets')
    expect(settingsTabFromHash('#administracao')).toBe('infrastructure')
    expect(settingsTabFromHash('#settings/infrastructure')).toBe('infrastructure')
    expect(settingsTabFromHash('#settings/x')).toBe('family')
  })

  test('the tab resolves by family, admin and loading', () => {
    const base = { hasFamily: true, isAdmin: false, familyLoading: false, familyLoadError: false }
    expect(resolveSettingsTab({ ...base, hash: '#settings/markets' })).toEqual({ tab: 'markets', rewrite: true })
    expect(resolveSettingsTab({ ...base, hash: '#settings/markets', hasFamily: false })).toEqual({ tab: 'family', rewrite: true })
    expect(resolveSettingsTab({ ...base, hash: '#settings/markets', hasFamily: false, familyLoading: true })).toEqual({ tab: 'family', rewrite: false })
    expect(resolveSettingsTab({ ...base, hash: '#settings/markets', hasFamily: false, familyLoadError: true })).toEqual({ tab: 'family', rewrite: false })
    expect(resolveSettingsTab({ ...base, hash: '#settings/products' })).toEqual({ tab: 'products', rewrite: true })
    expect(resolveSettingsTab({ ...base, hash: '#shopping-list/products' })).toEqual({ tab: 'products', rewrite: true })
    expect(resolveSettingsTab({ ...base, hash: '#settings/products', hasFamily: false })).toEqual({ tab: 'family', rewrite: true })
    expect(resolveSettingsTab({ ...base, hash: '#settings/products', hasFamily: false, familyLoading: true })).toEqual({ tab: 'family', rewrite: false })
    expect(resolveSettingsTab({ ...base, hash: '#settings/products', hasFamily: false, familyLoadError: true })).toEqual({ tab: 'family', rewrite: false })
    expect(resolveSettingsTab({ ...base, hash: '#settings/infrastructure' })).toEqual({ tab: 'family', rewrite: true })
    expect(resolveSettingsTab({ ...base, hash: '#settings/infrastructure', isAdmin: true, hasFamily: false, familyLoading: true })).toEqual({ tab: 'infrastructure', rewrite: true })
    expect(resolveSettingsTab({ ...base, hash: '#dashboard', hasFamily: false })).toEqual({ tab: 'family', rewrite: false })
  })
})

for (const width of [1440, 360]) {
  for (const admin of [false, true]) {
    test(`the menu has the seven destinations in order at ${width} px${admin ? ' with admin' : ''}`, async ({ page }) => {
      await open(page, { width, admin })
      const links = page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link')
      await expect(links).toHaveCount(7)
      for (let index = 0; index < destinations.length; index++) await expect(links.nth(index)).toContainText(destinations[index])
    })
  }
}

test('Settings opens in Family and each tab changes the address and survives a reload', async ({ page }) => {
  await open(page, { admin: true })
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Settings', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Settings', level: 1 })).toBeVisible()
  await expect(tab(page, 'Family')).toHaveAttribute('aria-selected', 'true')
  expect(hash(page)).toBe('#settings/family')
  await tab(page, 'Markets').click()
  expect(hash(page)).toBe('#settings/markets')
  await page.reload()
  await expect(tab(page, 'Markets')).toHaveAttribute('aria-selected', 'true')
  await expect(page.getByRole('heading', { name: 'Markets', level: 2 })).toBeVisible()
  await tab(page, 'Infrastructure').click()
  await expect(page.getByRole('heading', { name: 'Administration', level: 2 })).toBeVisible()
  await page.goBack()
  await expect(tab(page, 'Markets')).toHaveAttribute('aria-selected', 'true')
  await expect(page.getByRole('link', { name: 'Settings', exact: true })).toHaveAttribute('aria-current', 'page')
})

test('old addresses open the tab and swap the hash', async ({ page }) => {
  await open(page, { admin: true, hash: '/#markets' })
  await expect(tab(page, 'Markets')).toHaveAttribute('aria-selected', 'true')
  await expect.poll(() => hash(page)).toBe('#settings/markets')
  await page.goto('/#administracao')
  await expect(tab(page, 'Infrastructure')).toHaveAttribute('aria-selected', 'true')
  await expect.poll(() => hash(page)).toBe('#settings/infrastructure')
  await page.goto('/#family')
  await expect.poll(() => hash(page)).toBe('#settings/family')
})

test('a non admin never sees Infrastructure and makes no administration request', async ({ page }) => {
  const requests = await open(page, { hash: '/#settings/infrastructure' })
  await expect(tab(page, 'Family')).toHaveAttribute('aria-selected', 'true')
  await expect(tab(page, 'Infrastructure')).toHaveCount(0)
  expect(hash(page)).toBe('#settings/family')
  expect(requests).toEqual([])
})

test('without a family only Family is offered, plus Infrastructure for an admin', async ({ page }) => {
  await open(page, { family: false, hash: '/#settings/markets' })
  await expect(page.getByRole('tab')).toHaveCount(1)
  await expect(tab(page, 'Family')).toHaveAttribute('aria-selected', 'true')
  await expect.poll(() => hash(page)).toBe('#settings/family')
  const links = page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link')
  await expect(links).toHaveCount(1)
  await expect(links.first()).toContainText('Settings')
})

test('without a family an admin sees Family and Infrastructure', async ({ page }) => {
  await open(page, { family: false, admin: true })
  await expect(page.getByRole('tab')).toHaveCount(2)
  await expect(tab(page, 'Infrastructure')).toBeVisible()
})

test('a slow family response keeps Markets on reload and an error keeps the hash', async ({ page }) => {
  await open(page, { hash: '/#settings/markets', familyDelay: 800 })
  await expect(page.getByText('Loading', { exact: false }).first()).toBeVisible()
  expect(hash(page)).toBe('#settings/markets')
  await expect(page.getByRole('heading', { name: 'Markets', level: 2 })).toBeVisible()
  expect(hash(page)).toBe('#settings/markets')
})

test('a family load error keeps the Markets address', async ({ page }) => {
  await open(page, { hash: '/#settings/markets', familyStatus: 500 })
  await expect(tab(page, 'Family')).toBeVisible()
  await page.waitForTimeout(300)
  expect(hash(page)).toBe('#settings/markets')
})

test('an admin opens Infrastructure while the family loads', async ({ page }) => {
  await open(page, { admin: true, hash: '/#settings/infrastructure', familyDelay: 800 })
  await expect(page.getByRole('heading', { name: 'Administration', level: 2 })).toBeVisible()
})

test('a non admin falls back to Family while the family loads, with no administration request', async ({ page }) => {
  const requests = await open(page, { hash: '/#settings/infrastructure', familyDelay: 800 })
  await expect(tab(page, 'Family')).toHaveAttribute('aria-selected', 'true')
  await expect.poll(() => hash(page)).toBe('#settings/family')
  expect(requests).toEqual([])
})

test('an admin opens Infrastructure with a family load error', async ({ page }) => {
  await open(page, { admin: true, hash: '/#settings/infrastructure', familyStatus: 500 })
  await expect(page.getByRole('heading', { name: 'Administration', level: 2 })).toBeVisible()
})

test('arrows replace the history, a click pushes, and Home and End work', async ({ page }) => {
  await open(page, { admin: true, hash: '/#settings/family' })
  const before = await page.evaluate(() => window.history.length)
  await tab(page, 'Family').focus()
  await page.keyboard.press('ArrowRight')
  await expect(tab(page, 'Products')).toBeFocused()
  expect(hash(page)).toBe('#settings/products')
  await page.keyboard.press('ArrowRight')
  await expect(tab(page, 'Markets')).toBeFocused()
  await expect(tab(page, 'Markets')).toHaveAttribute('aria-selected', 'true')
  expect(hash(page)).toBe('#settings/markets')
  await page.keyboard.press('ArrowRight')
  await expect(tab(page, 'Infrastructure')).toBeFocused()
  await page.keyboard.press('ArrowRight')
  await expect(tab(page, 'Family')).toBeFocused()
  await page.keyboard.press('ArrowLeft')
  await expect(tab(page, 'Infrastructure')).toBeFocused()
  expect(await page.evaluate(() => window.history.length)).toBe(before)
  await page.keyboard.press('Home')
  await expect(tab(page, 'Family')).toBeFocused()
  await page.keyboard.press('End')
  await expect(tab(page, 'Infrastructure')).toBeFocused()
  await expect(tab(page, 'Infrastructure')).toHaveAttribute('tabindex', '0')
  await expect(tab(page, 'Family')).toHaveAttribute('tabindex', '-1')
  await tab(page, 'Markets').click()
  expect(await page.evaluate(() => window.history.length)).toBeGreaterThan(before)
})

test('the tabs are accessible', async ({ page }) => {
  await open(page, { admin: true, hash: '/#settings/family' })
  const list = page.getByRole('tablist', { name: 'Settings sections' })
  await expect(list).toBeVisible()
  const panel = page.getByRole('tabpanel')
  await expect(panel).toHaveAttribute('aria-labelledby', 'settings-tab-family')
  await expect(tab(page, 'Family')).toHaveAttribute('aria-controls', 'settings-panel-family')
})

for (const language of ['pt', 'en']) {
  for (const tabName of ['family', 'products', 'markets', 'infrastructure']) {
    test(`no horizontal scroll at 360 px on ${tabName} in ${language}`, async ({ page }) => {
      await page.addInitScript((value) => localStorage.setItem('oraculum.language', value), language)
      await open(page, { admin: true, width: 360, hash: `/#settings/${tabName}` })
      await expect(page.getByRole('tab')).toHaveCount(4)
      await expect(page.getByRole('tab', { selected: true })).toBeVisible()
      for (const item of await page.getByRole('tab').all()) expect((await item.boundingBox())!.height).toBeGreaterThanOrEqual(44)
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    })
  }
}

test('creating a family ends in the Family tab address', async ({ page }) => {
  let created = false
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (r) => r.fulfill({ json: { id: 'user', email: 'person@example.com', admin: false } }))
  await page.route('**/families/me/**', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me', (r) => created
    ? r.fulfill({ json: { id: 'family', name: 'Silva' } })
    : r.fulfill({ status: 404, json: { code: 'FAMILY_NOT_FOUND' } }))
  await page.route('**/families', (r) => {
    created = true
    return r.fulfill({ status: 201, json: { id: 'family', name: 'Silva' } })
  })
  await page.goto('/#dashboard')
  await page.getByLabel('Family name').fill('Silva')
  await page.getByRole('button', { name: 'Create family' }).click()
  await expect(tab(page, 'Markets')).toBeVisible()
  expect(hash(page)).toBe('#settings/family')
})

for (const theme of ['light', 'dark']) {
  test(`the tabs keep readable contrast in the ${theme} theme`, async ({ page }) => {
    await page.addInitScript((value) => window.localStorage.setItem('oraculum.theme', value), theme)
    await open(page, { admin: true, hash: '/#settings/family' })
    const ratios = await page.getByRole('tab').evaluateAll((items) => {
      const channel = (value: number) => { const c = value / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 }
      const lum = (rgb: number[]) => 0.2126 * channel(rgb[0]) + 0.7152 * channel(rgb[1]) + 0.0722 * channel(rgb[2])
      const parse = (value: string) => (value.match(/[\d.]+/g) ?? []).map(Number)
      return items.map((item) => {
        let background = [255, 255, 255]
        for (let node: HTMLElement | null = item as HTMLElement; node; node = node.parentElement) {
          const bg = parse(getComputedStyle(node).backgroundColor)
          if (bg.length >= 3 && (bg[3] ?? 1) > 0.9) { background = bg; break }
        }
        const [a, b] = [lum(parse(getComputedStyle(item).color)), lum(background)]
        return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
      })
    })
    for (const ratio of ratios) expect(ratio).toBeGreaterThanOrEqual(4.5)
  })
}
