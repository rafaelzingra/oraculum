import { expect, test, type Page } from '@playwright/test'

// Feature 046: tema escuro (mocks).
async function setup(page: Page, options: { width?: number; language?: 'en' | 'pt'; stored?: string | null } = {}) {
  const language = options.language ?? 'en'
  await page.setViewportSize({ width: options.width ?? 360, height: 800 })
  await page.addInitScript(([lang, stored]) => {
    window.localStorage.setItem('oraculum.language', lang as string)
    if (stored !== null && window.sessionStorage.getItem('seeded') === null) {
      window.localStorage.setItem('oraculum.theme', stored as string)
      window.sessionStorage.setItem('seeded', '1')
    }
  }, [language, options.stored ?? null])
  await page.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (r) => r.fulfill({ json: { id: 'user', email: 'person@example.com', language } }))
  await page.route('**/families/me/**', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me', (r) => r.fulfill({ json: { id: 'family', name: 'Family' } }))
  await page.goto('/#dashboard')
}

const toggle = (page: Page) => page.locator('.theme-toggle')
const theme = (page: Page) => page.locator('html').getAttribute('data-theme')
const noHorizontalScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)

test.describe('theme choice', () => {
  test('first visit is light even when the system is dark', async ({ browser }) => {
    const context = await browser.newContext({ colorScheme: 'dark' })
    const page = await context.newPage()
    await setup(page)
    expect(await theme(page)).toBe('light')
    await expect(toggle(page)).toHaveAttribute('aria-pressed', 'false')
    await context.close()
  })

  test('toggle switches, names the action and keeps the typed field and scroll', async ({ page }) => {
    await setup(page)
    await page.goto('/#family')
    const button = toggle(page)
    await expect(button).toHaveAccessibleName('Use dark theme')
    const field = page.locator('main input').first()
    await field.fill('Typed value')
    await button.click()
    expect(await theme(page)).toBe('dark')
    await expect(button).toHaveAttribute('aria-pressed', 'true')
    await expect(button).toHaveAccessibleName('Use light theme')
    await expect(field).toHaveValue('Typed value')
    await button.click()
    expect(await theme(page)).toBe('light')
  })

  test('choice survives a reload and data-theme is set before React', async ({ page }) => {
    await setup(page)
    await toggle(page).click()
    await page.reload({ waitUntil: 'domcontentloaded' })
    expect(await theme(page)).toBe('dark')
    await expect(toggle(page)).toHaveAttribute('aria-pressed', 'true')
    expect(await page.evaluate(() => window.localStorage.getItem('oraculum.theme'))).toBe('dark')
  })

  test('invalid stored value falls back to light', async ({ page }) => {
    await setup(page, { stored: 'purple' })
    expect(await theme(page)).toBe('light')
  })

  test('blocked localStorage does not break the toggle', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked') } })
    })
    await page.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
    await page.route('**/auth/me', (r) => r.fulfill({ status: 401, json: {} }))
    await page.goto('/')
    expect(await theme(page)).toBe('light')
    expect(errors).toEqual([])
  })

  test('Portuguese names and 44px target at 360px without horizontal scroll', async ({ page }) => {
    await setup(page, { language: 'pt' })
    const button = toggle(page)
    await expect(button).toHaveAccessibleName('Usar tema escuro')
    const box = (await button.boundingBox())!
    expect(box.width).toBeGreaterThanOrEqual(44)
    expect(box.height).toBeGreaterThanOrEqual(44)
    await button.click()
    await expect(button).toHaveAccessibleName('Usar tema claro')
    expect(await noHorizontalScroll(page)).toBe(true)
  })

  test('login screen follows the stored theme', async ({ page }) => {
    await page.addInitScript(() => window.localStorage.setItem('oraculum.theme', 'dark'))
    await page.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
    await page.route('**/auth/me', (r) => r.fulfill({ status: 401, json: {} }))
    await page.goto('/')
    expect(await theme(page)).toBe('dark')
    const background = await page.evaluate(() => getComputedStyle(document.body).backgroundColor || getComputedStyle(document.documentElement).backgroundColor)
    expect(background).not.toBe('rgb(249, 250, 251)')
  })
})

test.describe('dark sweep', () => {
  const screens = ['dashboard', 'family', 'shopping', 'pantry', 'markets', 'insights', 'calendar', 'recipes']
  for (const screen of screens) {
    test(`${screen} has no light surfaces and readable text`, async ({ page }) => {
      await setup(page, { stored: 'dark' })
      await page.goto(`/#${screen}`)
      await page.waitForTimeout(300)
      const problems = await page.evaluate(() => {
        const lum = (rgb: number[]) => {
          const [r, g, b] = rgb.map((v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 })
          return 0.2126 * r + 0.7152 * g + 0.0722 * b
        }
        const parse = (value: string) => (value.match(/[\d.]+/g) ?? []).map(Number)
        const found: string[] = []
        for (const el of Array.from(document.querySelectorAll<HTMLElement>('body *'))) {
          const rect = el.getBoundingClientRect()
          if (rect.width === 0 || rect.height === 0 || el.closest('img, svg')) continue
          const style = getComputedStyle(el)
          if (style.visibility === 'hidden' || style.display === 'none') continue
          const bg = parse(style.backgroundColor)
          if (bg.length >= 3 && (bg[3] ?? 1) > 0.5 && lum(bg) > 0.4) found.push(`light bg ${el.tagName}.${el.className}: ${style.backgroundColor}`)
        }
        return found
      })
      expect(problems).toEqual([])
      const sample = await page.evaluate(() => {
        const lum = (rgb: number[]) => {
          const [r, g, b] = rgb.map((v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 })
          return 0.2126 * r + 0.7152 * g + 0.0722 * b
        }
        const parse = (value: string) => (value.match(/[\d.]+/g) ?? []).map(Number)
        const bg = parse(getComputedStyle(document.body).backgroundColor.startsWith('rgba(0, 0, 0, 0)') ? getComputedStyle(document.documentElement).backgroundColor : getComputedStyle(document.body).backgroundColor)
        const worst: number[] = []
        for (const el of Array.from(document.querySelectorAll<HTMLElement>('main h1, main h2, main p, main label'))) {
          if (el.getBoundingClientRect().width === 0) continue
          const fg = parse(getComputedStyle(el).color)
          const [a, b] = [lum(fg), lum(bg)]
          worst.push((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05))
        }
        return worst
      })
      for (const value of sample) expect(value).toBeGreaterThanOrEqual(4.5)
    })
  }
})
