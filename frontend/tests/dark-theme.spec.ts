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

  for (const language of ['en', 'pt'] as const) {
    for (const stored of ['light', 'dark']) {
      test(`360px without horizontal scroll in ${language} with the ${stored} theme`, async ({ page }) => {
        await setup(page, { language, stored })
        expect(await theme(page)).toBe(stored)
        expect(await noHorizontalScroll(page)).toBe(true)
        await page.goto('/#family')
        expect(await noHorizontalScroll(page)).toBe(true)
      })
    }
  }

  test('toggling keeps the scroll position', async ({ page }) => {
    await setup(page)
    await page.goto('/#family')
    await page.evaluate(() => {
      const spacer = document.createElement('div')
      spacer.style.height = '3000px'
      document.querySelector('main')?.appendChild(spacer)
      window.scrollTo(0, 400)
    })
    const before = await page.evaluate(() => window.scrollY)
    expect(before).toBeGreaterThan(0)
    await toggle(page).click()
    expect(await theme(page)).toBe('dark')
    expect(await page.evaluate(() => window.scrollY)).toBe(before)
  })

  test('login screen follows the stored theme', async ({ page }) => {
    await page.addInitScript(() => window.localStorage.setItem('oraculum.theme', 'dark'))
    await page.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
    await page.route('**/auth/me', (r) => r.fulfill({ status: 401, json: {} }))
    await page.goto('/')
    expect(await theme(page)).toBe('dark')
    const background = await page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor)
    expect(background).toBe('rgb(15, 15, 23)')
  })
})


// Varredura no escuro: fundo claro fixo e contraste do texto contra o fundo efetivo (ancestral opaco mais próximo).
async function sweep(page: Page) {
  return page.evaluate(() => {
    const lum = (rgb: number[]) => {
      const [r, g, b] = rgb.map((v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 })
      return 0.2126 * r + 0.7152 * g + 0.0722 * b
    }
    const parse = (value: string) => (value.match(/[\d.]+/g) ?? []).map(Number)
    const effectiveBackground = (element: HTMLElement) => {
      for (let node: HTMLElement | null = element; node; node = node.parentElement) {
        const bg = parse(getComputedStyle(node).backgroundColor)
        if (bg.length >= 3 && (bg[3] ?? 1) > 0.9) return bg
      }
      return parse(getComputedStyle(document.documentElement).backgroundColor)
    }
    const problems: string[] = []
    for (const el of Array.from(document.querySelectorAll<HTMLElement>('body *'))) {
      const rect = el.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0 || el.closest('img, svg')) continue
      const style = getComputedStyle(el)
      if (style.visibility === 'hidden' || style.display === 'none') continue
      const bg = parse(style.backgroundColor)
      if (bg.length >= 3 && (bg[3] ?? 1) > 0.5 && lum(bg) > 0.4) problems.push(`light bg ${el.tagName}.${el.className}: ${style.backgroundColor}`)
      const ownText = Array.from(el.childNodes).some((n) => n.nodeType === Node.TEXT_NODE && (n.textContent ?? '').trim() !== '')
      if (!ownText) continue
      const [a, b] = [lum(parse(style.color)), lum(effectiveBackground(el))]
      const contrast = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
      if (contrast < 4.5) problems.push(`low contrast ${contrast.toFixed(2)} ${el.tagName}.${el.className}: ${(el.textContent ?? '').trim().slice(0, 30)}`)
    }
    return problems
  })
}

test.describe('dark sweep', () => {
  const screens = ['dashboard', 'family', 'shopping', 'pantry', 'markets', 'insights', 'calendar', 'recipes']
  for (const screen of screens) {
    test(`${screen} has no light surfaces and readable text`, async ({ page }) => {
      await setup(page, { stored: 'dark' })
      await page.goto(`/#${screen}`)
      await page.waitForTimeout(300)
      expect(await sweep(page)).toEqual([])
    })
  }

  test('profile menu is readable in the dark theme', async ({ page }) => {
    await setup(page, { stored: 'dark' })
    await page.locator('.profile-menu summary').click()
    await expect(page.locator('.profile-menu[open]')).toBeVisible()
    expect(await sweep(page)).toEqual([])
  })

  test('status messages and error state are readable in the dark theme', async ({ page }) => {
    await setup(page, { stored: 'dark' })
    await page.route('**/families/me', (r) => r.fulfill({ status: 500, json: { message: 'boom' } }))
    await page.goto('/#family')
    await page.evaluate(() => {
      const main = document.querySelector('main')!
      for (const kind of ['', ' message--success', ' message--error', ' message--warning']) {
        const note = document.createElement('p')
        note.className = `message${kind}`
        note.textContent = `Status sample${kind}`
        main.appendChild(note)
      }
    })
    expect(await sweep(page)).toEqual([])
  })

  for (const stored of ['dark', 'light'] as const) {
    test(`notification badge is readable in the ${stored} theme`, async ({ page }) => {
      await setup(page, { stored })
      await page.evaluate(() => {
        const badge = document.createElement('span')
        badge.className = 'notification-bell__badge'
        badge.textContent = '9+'
        badge.dataset.testBadge = 'true'
        document.body.appendChild(badge)
      })
      const contrast = await page.locator('[data-test-badge]').evaluate((el) => {
        const lum = (value: string) => {
          const [r, g, b] = (value.match(/[\d.]+/g) ?? []).map(Number).slice(0, 3).map((v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 })
          return 0.2126 * r + 0.7152 * g + 0.0722 * b
        }
        const style = getComputedStyle(el)
        const [a, b] = [lum(style.color), lum(style.backgroundColor)]
        return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
      })
      expect(contrast).toBeGreaterThanOrEqual(4.5)
    })
  }

  test('photo credit links are readable in the dark theme', async ({ page }) => {
    await setup(page, { stored: 'dark' })
    await page.goto('/#pantry')
    await page.evaluate(() => {
      const credit = document.createElement('p')
      credit.className = 'photo-credit'
      credit.innerHTML = 'Photos: <a href="https://world.openfoodfacts.org">Open Food Facts</a> · <a href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA</a>'
      document.querySelector('main')!.appendChild(credit)
    })
    expect(await sweep(page)).toEqual([])
  })
})
