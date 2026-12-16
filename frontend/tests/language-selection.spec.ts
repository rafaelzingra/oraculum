import { expect, test, type Page } from '@playwright/test'
import { setupCalendar } from './calendar-support'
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

/** Botão único de idioma (048): o rótulo diz o idioma atual e o destino; o texto visível é o idioma atual. */
const languageButton = (page: Page) => page.locator('.language-switch__button').filter({ visible: true }).first()
async function switchTo(page: Page, target: 'PT' | 'EN') {
  await page.getByRole('button', { name: new RegExp(`(Switch to|Mudar para) ${target}$`) }).click()
  await expect(languageButton(page)).toHaveText(target)
}

test('opens in Portuguese and switches to English without reload keeping the typed form', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Entrar', exact: true })).toBeVisible()
  await page.getByLabel('E-mail').fill('someone@example.test')
  await page.evaluate(() => { (window as unknown as { marker: string }).marker = 'same-page' })
  await switchTo(page, 'EN')
  await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible()
  await expect(page.getByLabel('Email')).toHaveValue('someone@example.test')
  expect(await page.evaluate(() => (window as unknown as { marker: string }).marker)).toBe('same-page')
  await expect(page.getByRole('button', { name: 'Language EN. Switch to PT', exact: true })).toHaveText('EN')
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
  await switchTo(page, 'EN')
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
  await switchTo(page, 'EN')
  await expect(nav(page, 'Main navigation')).toBeVisible()
  await expect(page.getByRole('status').filter({ hasText: 'Language not saved to your account.' })).toBeVisible()
})

test('backend messages follow the chosen language', async ({ page }) => {
  const pt = await page.request.post('/auth/login', { data: { email: 'nobody@example.test', password: 'x' }, headers: { 'Accept-Language': 'pt-BR' } })
  const en = await page.request.post('/auth/login', { data: { email: 'nobody@example.test', password: 'x' }, headers: { 'Accept-Language': 'en' } })
  expect(pt.ok()).toBe(false)
  expect((await pt.json()).error).toBe('Credenciais inválidas.')
  expect((await en.json()).error).toBe('Invalid credentials.')
})

const screens = [
  { hash: '#pantry', pt: 'Despensa', en: 'Pantry' },
  { hash: '#recipes', pt: 'Receitas', en: 'Recipes' },
  { hash: '#markets', pt: 'Mercados', en: 'Markets' },
  { hash: '#shopping-list/list', pt: 'Lista de compras', en: 'Shopping list' },
  { hash: '#shopping-list/products', pt: 'Produtos', en: 'Products' },
  { hash: '#shopping-list/receipt', pt: 'Importar cupom', en: 'Import receipt' },
  { hash: '#insights', pt: 'Análises', en: 'Insights' },
]

test('each screen shows its texts in Portuguese and, after the switch, in English', async ({ page }) => {
  await signUp(page, 'pt')
  for (const screen of screens) {
    await page.goto(`/${screen.hash}`)
    await expect(page.getByRole('heading', { name: screen.pt, exact: true }).first(), screen.hash).toBeVisible()
    await switchTo(page, 'EN')
    await expect(page.getByRole('heading', { name: screen.en, exact: true }).first(), screen.hash).toBeVisible()
    await expect(page.getByRole('heading', { name: screen.pt, exact: true })).toHaveCount(0)
    await switchTo(page, 'PT')
    await expect(page.getByRole('heading', { name: screen.pt, exact: true }).first()).toBeVisible()
  }
})

test('switching keeps the typed form and does not reload what already loaded', async ({ page }) => {
  await signUp(page, 'pt')
  const reads: string[] = []
  page.on('request', (request) => {
    if (request.method() === 'GET' && /\/families\/me\/stores$/.test(new URL(request.url()).pathname)) reads.push(request.url())
  })
  await page.goto('/#markets')
  await expect(page.getByRole('heading', { name: 'Mercados', exact: true })).toBeVisible()
  await page.getByLabel('Nome do mercado').fill('Mercado do bairro')
  await expect.poll(() => reads.length).toBe(1)
  await switchTo(page, 'EN')
  await expect(page.getByLabel('Store name')).toHaveValue('Mercado do bairro')
  await page.waitForTimeout(300)
  expect(reads.length).toBe(1)

})

test('switching keeps the open month and does not reload the events already read', async ({ page }) => {
  const mock = await setupCalendar(page)
  await page.goto('/#calendar')
  await expect(page.getByRole('heading', { name: 'Calendário', level: 1 })).toBeVisible()
  await page.getByRole('button', { name: 'Próximo mês', exact: true }).click()
  await expect(page.getByRole('heading', { level: 2, name: 'janeiro de 2027', exact: true })).toBeVisible()
  await expect.poll(() => mock.eventRequests.length).toBe(2)
  await switchTo(page, 'EN')
  await expect(page.getByRole('heading', { level: 2, name: 'January 2027', exact: true })).toBeVisible()
  await page.waitForTimeout(300)
  expect(mock.eventRequests.length).toBe(2)
})

test('a load error in state is discarded on the switch and the read is retried', async ({ page }) => {
  await signUp(page, 'pt')
  let reads = 0
  await page.route('**/families/me/pantry', (route) => {
    reads += 1
    if (reads === 1) return route.fulfill({ status: 500, json: { error: 'x' } })
    return route.continue()
  })
  await page.goto('/#pantry')
  await expect(page.getByText('Não foi possível carregar a despensa.')).toBeVisible()
  await switchTo(page, 'EN')
  await expect(page.getByText('Não foi possível carregar a despensa.')).toHaveCount(0)
  await expect(page.getByText('Could not load pantry.')).toHaveCount(0)
  // Leituras: a da tela (falha), a do sino (que lê a despensa depois das suas leituras) e a nova da tela após a troca.
  await expect.poll(() => reads).toBe(3)
})

test('a photo dialog error follows the switch without closing the dialog', async ({ page }) => {
  await signUp(page, 'pt')
  expect((await page.request.post('/families/me/products', { data: { name: 'Arroz', category: 'pantry_staples', unit: 'unidade' } })).ok()).toBe(true)
  await page.route('**/families/me/products/*/photo-options', (route) => route.fulfill({ status: 502, json: { error: 'x', code: 'PHOTOS_UNAVAILABLE' } }))
  await page.route('**/families/me/product-photos/sync', (route) => route.fulfill({ json: { processed: 0, pending: 0 } }))
  await page.goto('/#shopping-list/products')
  await page.getByRole('button', { name: /^Arroz, / }).click()
  await page.getByRole('button', { name: /^Foto de Arroz/ }).click()
  await expect(page.getByText('Não foi possível carregar as fotos. Tente de novo.')).toBeVisible()
  await switchTo(page, 'EN')
  await expect(page.getByText('Could not load photos. Try again.')).toBeVisible()
  await expect(page.getByText('Não foi possível carregar as fotos. Tente de novo.')).toHaveCount(0)
})

test('an app notice on the family access follows the switch', async ({ page, context }) => {
  await signUp(page, 'pt')
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('/#family')
  await page.getByRole('button', { name: 'Convidar pessoa' }).click()
  await page.getByRole('button', { name: 'Copiar link' }).click()
  await expect(page.getByText('Link copiado.')).toBeVisible()
  await switchTo(page, 'EN')
  await expect(page.getByText('Link copied.')).toBeVisible()
  await expect(page.getByText('Link copiado.')).toHaveCount(0)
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
    const box = await languageButton(page).boundingBox()
    expect(box?.width).toBeGreaterThanOrEqual(44)
    expect(box?.height).toBeGreaterThanOrEqual(44)
    for (const link of await nav(page, language === 'pt' ? 'Navegação principal' : 'Main navigation').getByRole('link').all()) {
      const box = await link.boundingBox()
      expect(box?.height).toBeGreaterThanOrEqual(44)
    }
  })
}

test('360 px: the save-failed warning stays inside the viewport and the public screen has none', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.goto('/')
  await switchTo(page, 'EN')
  await expect(page.getByRole('status').filter({ hasText: 'Language not saved to your account.' })).toHaveCount(0)
  await signUp(page, 'pt')
  await page.route('**/auth/me/language', (route) => route.fulfill({ status: 500, json: { error: 'x' } }))
  await page.goto('/')
  await expect(nav(page, 'Navegação principal')).toBeVisible()
  await switchTo(page, 'EN')
  const warning = page.getByRole('status').filter({ hasText: 'Language not saved to your account.' })
  await expect(warning).toBeVisible()
  const box = (await warning.boundingBox())!
  expect(box.x).toBeGreaterThanOrEqual(0)
  expect(box.x + box.width).toBeLessThanOrEqual(360)
})

test('header controls: logo is an image linking home, four 44 px controls aligned right in order, no hover change', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await signUp(page, 'pt')
  await page.goto('/#family')
  const logo = page.locator('.topbar-brand').getByRole('img', { name: 'Oraculum' })
  await expect(logo).toBeVisible()
  const link = page.locator('.topbar-brand a.brand')
  await expect(link).toHaveAttribute('href', '#dashboard')
  const before = await link.evaluate((element) => { const s = getComputedStyle(element); return [s.backgroundColor, s.color, s.textDecorationLine, s.opacity].join('|') })
  await link.hover()
  const after = await link.evaluate((element) => { const s = getComputedStyle(element); return [s.backgroundColor, s.color, s.textDecorationLine, s.opacity].join('|') })
  expect(after).toBe(before)
  const controls = page.locator('.topbar-actions > *')
  expect(await controls.count()).toBe(4)
  const boxes = await controls.evaluateAll((elements) => elements.map((element) => {
    const rect = (element.querySelector('button, summary') ?? element).getBoundingClientRect()
    return { x: rect.x, y: rect.y, width: rect.width, height: rect.height }
  }))
  for (const box of boxes) {
    expect(box.width).toBeGreaterThanOrEqual(44)
    expect(box.height).toBeGreaterThanOrEqual(44)
    expect(box.y).toBeCloseTo(boxes[0].y, 0)
  }
  for (let index = 1; index < boxes.length; index += 1) {
    expect(boxes[index].x).toBeGreaterThan(boxes[index - 1].x)
    expect(boxes[index].x - (boxes[index - 1].x + boxes[index - 1].width)).toBeCloseTo(8, 0)
  }
  expect(boxes[0].x + 0).toBeGreaterThan(640)
})
