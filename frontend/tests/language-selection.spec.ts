import { expect, test, type Page } from '@playwright/test'
import { applyLanguage } from '../src/i18n/currentLanguage'
import { formatDate, formatMoney } from '../src/i18n/format'

// Padrão do produto: sem escolha prévia, tudo em português (a config global fixa "en" nos outros testes).
test.use({ storageState: { cookies: [], origins: [] } })

async function signUp(page: Page, language: 'pt' | 'en') {
  const email = `lang-${crypto.randomUUID()}@example.test`
  const password = 'Valid123!'
  expect((await page.request.post('/auth/register', { data: { email, password } })).ok()).toBe(true)
  expect((await page.request.post('/auth/login', { data: { email, password } })).ok()).toBe(true)
  expect((await page.request.put('/auth/me/language', { data: { language } })).status()).toBe(204)
  expect((await page.request.post('/families', { data: { name: 'Language family' } })).ok()).toBe(true)
  return { email, password }
}

const nav = (page: Page, name: string) => page.getByRole('navigation', { name })

test('opens in Portuguese and switches to English without reload keeping the typed form', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Entrar', exact: true })).toBeVisible()
  await page.getByLabel('E-mail').fill('someone@example.test')
  await page.evaluate(() => { (window as unknown as { marker: string }).marker = 'same-page' })
  await page.getByRole('button', { name: 'EN', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible()
  await expect(page.getByLabel('Email')).toHaveValue('someone@example.test')
  expect(await page.evaluate(() => (window as unknown as { marker: string }).marker)).toBe('same-page')
  await expect(page.getByRole('button', { name: 'EN', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await page.reload()
  await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible()
})

test('account language Portuguese: switching saves it, sends Accept-Language and survives a reload', async ({ page }) => {
  await signUp(page, 'pt')
  const headers: string[] = []
  page.on('request', (request) => {
    if (request.url().includes('/families/me')) headers.push(request.headers()['accept-language'] ?? '')
  })
  await page.goto('/')
  await expect(nav(page, 'Navegação principal')).toBeVisible()
  const saved = page.waitForRequest((request) => request.url().endsWith('/auth/me/language') && request.method() === 'PUT')
  await page.getByRole('button', { name: 'EN', exact: true }).click()
  expect((await saved).postDataJSON()).toEqual({ language: 'en' })
  await expect(nav(page, 'Main navigation')).toBeVisible()
  await page.getByRole('link', { name: 'Calendar', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Calendar', level: 1 })).toBeVisible()
  await expect.poll(() => headers.some((value) => value.startsWith('en'))).toBe(true)
  await page.reload()
  await expect(nav(page, 'Main navigation')).toBeVisible()
  await expect.poll(async () => (await page.request.get('/auth/me')).json().then((body) => body.language)).toBe('en')
})

test('the account language wins over the stored one', async ({ page }) => {
  await signUp(page, 'pt')
  await page.addInitScript(() => localStorage.setItem('oraculum.language', 'en'))
  await page.goto('/')
  await expect(nav(page, 'Navegação principal')).toBeVisible()
})

test('a failed save keeps the screen language and shows a warning', async ({ page }) => {
  await signUp(page, 'pt')
  await page.route('**/auth/me/language', (route) => route.fulfill({ status: 500, json: { error: 'x' } }))
  await page.goto('/')
  await expect(nav(page, 'Navegação principal')).toBeVisible()
  await page.getByRole('button', { name: 'EN', exact: true }).click()
  await expect(nav(page, 'Main navigation')).toBeVisible()
  await expect(page.getByRole('status').filter({ hasText: 'Language not saved to your account.' })).toBeVisible()
})

test('backend messages follow the chosen language', async ({ page }) => {
  const pt = await page.request.post('/auth/login', { data: { email: 'nobody@example.test', password: 'x' }, headers: { 'Accept-Language': 'pt-BR' } })
  const en = await page.request.post('/auth/login', { data: { email: 'nobody@example.test', password: 'x' }, headers: { 'Accept-Language': 'en' } })
  expect(pt.ok()).toBe(false)
  expect((await pt.json()).error).not.toBe((await en.json()).error)
})

test('dates and amounts follow the language format', () => {
  applyLanguage('pt')
  expect(formatDate('2026-03-25')).toBe('25/03/2026')
  expect(formatMoney(1234.5)).toBe('R$ 1.234,50')
  applyLanguage('en')
  expect(formatDate('2026-03-25')).toBe('03/25/2026')
  expect(formatMoney(1234.5)).toBe('R$ 1,234.50')
})

for (const language of ['pt', 'en'] as const) {
  test(`mobile 360 px in ${language}: no horizontal scroll and 44 px targets`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 })
    await signUp(page, language)
    await page.goto('/')
    await expect(nav(page, language === 'pt' ? 'Navegação principal' : 'Main navigation')).toBeVisible()
    for (const hash of ['#family', '#dashboard', '#calendar', '#pantry', '#insights']) {
      await page.goto(`/${hash}`)
      await page.waitForTimeout(300)
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), hash).toBe(true)
    }
    for (const option of ['PT', 'EN']) {
      const box = await page.getByRole('button', { name: option, exact: true }).boundingBox()
      expect(box?.width).toBeGreaterThanOrEqual(44)
      expect(box?.height).toBeGreaterThanOrEqual(44)
    }
    for (const link of await nav(page, language === 'pt' ? 'Navegação principal' : 'Main navigation').getByRole('link').all()) {
      const box = await link.boundingBox()
      expect(box?.height).toBeGreaterThanOrEqual(44)
    }
  })
}
