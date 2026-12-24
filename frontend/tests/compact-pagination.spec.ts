import { expect, test, type Page } from '@playwright/test'
import { openPantry } from './helpers'

// Feature 073: controle de paginação compacto no celular, em pt e en, nos dois temas, na Despensa.

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const pantry = Array.from({ length: 200 }, (_, index) => ({
  productId: uuid(index + 1), name: `Produto ${String(index + 1).padStart(3, '0')}`, category: 'pantry_staples', unit: 'unidade',
  status: 'in_stock', adjusted: false, lastPurchaseDate: '2026-12-01',
}))

async function setup(page: Page, options: { width?: number; language?: 'en' | 'pt'; theme?: 'light' | 'dark' } = {}) {
  const language = options.language ?? 'en'
  await page.setViewportSize({ width: options.width ?? 360, height: 740 })
  await page.addInitScript(([lang, theme]) => {
    window.localStorage.setItem('oraculum.language', lang)
    window.localStorage.setItem('oraculum.theme', theme)
  }, [language, options.theme ?? 'light'])
  await page.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (r) => r.fulfill({ json: { id: 'user', email: 'person@example.com', language } }))
  await page.route('**/families/me', (r) => r.fulfill({ json: { id: 'family', name: 'Family' } }))
  await page.route('**/families/me/pantry', (r) => r.fulfill({ json: pantry }))
  await page.route('**/families/me/{members,stores,purchases,products,shopping-list,shopping-list/suggestions}', (r) => r.fulfill({ json: [] }))
  await page.goto('/#pantry')
  if (language === 'en') await openPantry(page)
  else await expect(page.getByRole('heading', { name: 'Despensa', level: 1 })).toBeVisible()
}

const noHorizontalScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)

for (const [language, theme] of [['en', 'light'], ['pt', 'light'], ['pt', 'dark'], ['en', 'dark']] as const) {
  test(`compact control on the pantry at 360 px in ${language} with the ${theme} theme`, async ({ page }) => {
    await setup(page, { language, theme })
    expect(await page.locator('html').getAttribute('data-theme')).toBe(theme)
    const nav = page.getByRole('navigation', { name: language === 'pt' ? 'Paginação' : 'Pagination' })
    const next = page.getByRole('button', { name: language === 'pt' ? 'Próxima página' : 'Next page' })
    await nav.scrollIntoViewIfNeeded()
    for (let step = 0; step < 9; step++) await next.click()
    await expect(next).toBeDisabled()
    await expect(nav.locator('.pagination-page-short')).toHaveText(language === 'pt' ? '10 de 10' : '10 of 10')
    await expect(nav.locator('.pagination-total')).toHaveText(language === 'pt' ? '200 itens' : '200 items')
    expect((await nav.boundingBox())!.height).toBeLessThanOrEqual(48)
    const bar = (await page.locator('.sidebar').boundingBox())!
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
    const box = (await nav.boundingBox())!
    expect(box.y + box.height).toBeLessThanOrEqual(bar.y)
    expect(await noHorizontalScroll(page)).toBe(true)
  })
}

test('the pantry control stays on one line and clear of the bottom bar at 360 px', async ({ page }) => {
  await setup(page)
  const nav = page.getByRole('navigation', { name: 'Pagination' })
  await nav.scrollIntoViewIfNeeded()
  const previous = (await page.getByRole('button', { name: 'Previous page' }).boundingBox())!
  const next = (await page.getByRole('button', { name: 'Next page' }).boundingBox())!
  expect(previous.y).toBeCloseTo(next.y, 0)
  expect(previous.width).toBe(44)
})
