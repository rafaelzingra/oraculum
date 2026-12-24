import { expect, test, type Page } from '@playwright/test'

// Feature 062: revisão completa da interface em 360, 768 e 1440 px (API simulada, dados cheios).
const widths = [360, 768, 1440]
const long = 'Produto com nome muito longo para testar a quebra de linha'
const products = Array.from({ length: 25 }, (_, index) => ({
  id: `00000000-0000-4000-8000-0000000001${String(index).padStart(2, '0')}`, name: `${long} ${index + 1}`, category: 'pantry_staples', unit: 'quilograma',
}))
const list = Array.from({ length: 22 }, (_, index) => ({
  ...products[index], id: `00000000-0000-4000-8000-0000000002${String(index).padStart(2, '0')}`, productId: products[index].id,
  status: index % 4 === 0 ? 'completed' : 'necessary', fixed: false,
}))
const members = Array.from({ length: 6 }, (_, index) => ({
  id: `00000000-0000-4000-8000-0000000003${String(index).padStart(2, '0')}`, name: `Membro da família com nome longo ${index + 1}`, responsible: index === 0, primary: index === 0, gender: 'UNSPECIFIED',
}))
const stores = [{ id: '00000000-0000-4000-8000-000000000401', name: 'Supermercado Bairro Nobre Avenida Central Unidade' }]
const pantry = products.slice(0, 8).map((product, index) => ({
  productId: product.id, name: product.name, category: product.category, unit: product.unit,
  status: index % 2 === 0 ? 'running_low' : 'out_of_stock', adjusted: false, lastPurchaseDate: '2026-12-10',
}))
const today = new Date().toISOString().slice(0, 10)
const events = Array.from({ length: 6 }, (_, index) => ({
  id: `event-${index}`, title: `Reunião de família com título bem longo número ${index + 1}`, allDay: true, start: today, end: today, description: '', done: false,
}))
const purchases = [{
  id: '00000000-0000-4000-8000-000000000501', date: '2026-12-10', store: stores[0], itemCount: 1, total: '24.90',
  items: [{ product: products[0], quantity: '1', unitPrice: '24.90' }],
}]

type Options = { admin?: boolean; calendarError?: boolean; anonymous?: boolean; noFamily?: boolean }

async function setup(page: Page, { admin = false, calendarError = false, anonymous = false, noFamily = false }: Options = {}) {
  await page.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
  if (anonymous) {
    await page.route('**/auth/me', (r) => r.fulfill({ status: 401, json: { message: 'Unauthorized' } }))
    return
  }
  await page.route('**/auth/me', (r) => r.fulfill({ json: { id: 'user', email: 'person@example.com', admin } }))
  await page.route('**/families/me/**', (r) => r.fulfill({ json: [] }))
  if (calendarError) await page.route('**/families/me/calendar**', (r) => r.fulfill({ status: 500, json: { message: 'error' } }))
  await page.route('**/families/me/pantry', (r) => r.fulfill({ json: pantry }))
  await page.route('**/families/me/calendar/events**', (r) => r.fulfill({ json: events }))
  await page.route('**/families/me', (r) => noFamily
    ? r.fulfill({ status: 404, json: { error: 'Sem família.', code: 'FAMILY_NOT_FOUND' } })
    : r.fulfill({ json: { id: 'family', name: 'Family' } }))
  await page.route('**/families/invitations/lookup', (r) => r.fulfill({ json: { familyName: 'Silva', expiresAt: '2026-12-31T15:00:00Z' } }))
  await page.route('**/families/me/products', (r) => r.fulfill({ json: products }))
  await page.route('**/families/me/members', (r) => r.fulfill({ json: members }))
  await page.route('**/families/me/stores', (r) => r.fulfill({ json: stores }))
  await page.route('**/families/me/purchases', (r) => r.fulfill({ json: purchases }))
  await page.route('**/families/me/shopping-list', (r) => r.fulfill({ json: list }))
  if (calendarError) await page.route('**/families/me/calendar/**', (r) => r.fulfill({ status: 500, json: { message: 'error' } }))
  await page.route('**/families/me/invitations/active', (r) => r.fulfill({ json: { invitation: null } }))
}

const screens: { name: string; hash: string; options?: Options }[] = [
  { name: 'Dashboard', hash: '#dashboard' },
  { name: 'Dashboard, erro de eventos', hash: '#dashboard', options: { calendarError: true } },
  { name: 'Compras, menu', hash: '#shopping-list' },
  { name: 'Compras, lista', hash: '#shopping-list/list' },
  { name: 'Compras, ler cupom', hash: '#shopping-list/receipt' },
  { name: 'Configurações, Produtos', hash: '#settings/products' },
  { name: 'Compras, compra manual', hash: '#shopping-list/manual' },
  { name: 'Compras, histórico', hash: '#shopping-list/history' },
  { name: 'Despensa', hash: '#pantry' },
  { name: 'Análises', hash: '#insights' },
  { name: 'Calendário', hash: '#calendar', options: { calendarError: true } },
  { name: 'Receitas', hash: '#recipes' },
  { name: 'Configurações, Família', hash: '#settings/family' },
  { name: 'Configurações, Mercados', hash: '#settings/markets' },
  { name: 'Configurações, Infraestrutura', hash: '#settings/infrastructure', options: { admin: true } },
]

// Botões de rótulo curto da tabela (Spec): nunca mais largos que o rótulo mais 3 rem de preenchimento acima de 720 px.
const shortButtons = [
  '.dashboard-events > .dashboard-calendar-link', '.dashboard-events > .button', '.calendar-error > .button', '.panel-heading > .button',
  '#register-purchase .form > .button', '#register-purchase .form-actions > .button', '.store-form .form-actions > .button',
  '.family-access .form-actions > .button', '#members .form > .button',
]

async function openScreen(page: Page, screen: (typeof screens)[number], width: number) {
  await page.setViewportSize({ width, height: width === 360 ? 740 : 900 })
  await setup(page, screen.options)
  // Trocar só o hash não recarrega a página, e o networkidle abaixo não esperaria os dados da tela nova.
  await page.goto('about:blank')
  await page.goto(screen.hash)
  await expect(page.locator('main.application-content h1').first()).toBeVisible()
  await page.waitForLoadState('networkidle')
}

for (const width of widths) {
  test.describe(`${width} px`, () => {
    for (const screen of screens) {
      test(`${screen.name}: no horizontal scroll, main container and short buttons`, async ({ page }) => {
        await openScreen(page, screen, width)
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)

        const main = await page.locator('main.application-content').boundingBox()
        if (width >= 768) expect(main!.width).toBeGreaterThanOrEqual(width * 0.6)

        const wrapped = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('main button.button, main a.button')].filter((element) => {
          const label = element.textContent?.trim() ?? ''
          if (!label || label.length > 24 || element.getClientRects().length === 0) return false
          const range = document.createRange()
          range.selectNodeContents(element)
          return new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size > 1
        }).map((element) => element.textContent))
        if (width > 720) expect(wrapped, 'short button labels stay on one line').toEqual([])

        if (width > 720) {
          const buttons = await page.evaluate((selectors) => selectors.flatMap((selector) => [...document.querySelectorAll<HTMLElement>(selector)].map((element) => {
            const range = document.createRange()
            range.selectNodeContents(element)
            return { selector, label: element.textContent?.trim() ?? '', width: element.getBoundingClientRect().width, text: range.getBoundingClientRect().width }
          })), shortButtons)
          for (const button of buttons) {
            expect(button.width, `${button.selector} "${button.label}"`).toBeLessThanOrEqual(button.text + 48 + 2)
          }
        }
      })
    }

    test('Login: no horizontal scroll', async ({ page }) => {
      await page.setViewportSize({ width, height: 740 })
      await setup(page, { anonymous: true })
      await page.goto('/')
      await page.waitForLoadState('networkidle')
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    })
  })
}

test('Dashboard cards keep every word on one line at 768 px', async ({ page }) => {
  await openScreen(page, screens[0], 768)
  const split = await page.evaluate(() => {
    const broken: string[] = []
    const walker = document.createTreeWalker(document.querySelector('.dashboard-cards')!, NodeFilter.SHOW_TEXT)
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      for (const match of (node.textContent ?? '').matchAll(/\S+/g)) {
        const range = document.createRange()
        range.setStart(node, match.index!)
        range.setEnd(node, match.index! + match[0].length)
        const tops = new Set([...range.getClientRects()].map((rect) => Math.round(rect.top)))
        if (tops.size > 1) broken.push(match[0])
      }
    }
    return broken
  })
  expect(split).toEqual([])
})

test('the last item of each page stays above the bottom bar at 360 px', async ({ page }) => {
  for (const screen of screens.filter((item) => !item.options?.admin)) {
    await openScreen(page, screen, 360)
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
    const result = await page.evaluate(() => {
      const bar = document.querySelector('#application-navigation')!.getBoundingClientRect().top
      const content = [...document.querySelectorAll('main.application-content *')].filter((element) => element.getBoundingClientRect().height > 0 && !element.closest('.receipt-fab'))
      const fab = document.querySelector('.receipt-fab')?.getBoundingClientRect()
      return { bar: fab && fab.height > 0 ? Math.min(bar, fab.top) : bar, bottom: Math.max(...content.map((element) => element.getBoundingClientRect().bottom)) }
    })
    expect(result.bottom, screen.name).toBeLessThanOrEqual(result.bar + 1)
    await page.unrouteAll()
  }
})

for (const width of widths) {
  test(`Invite, bell and avatar menu at ${width} px: no horizontal scroll and inside the viewport`, async ({ page }) => {
    await page.setViewportSize({ width, height: 740 })
    await setup(page, { noFamily: true })
    await page.goto('/#invite=AbCdEfGhIjKlMnOpQrStUvWxYz0123456789-_AbCdE')
    await expect(page.getByRole('heading', { name: 'Join Silva' })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)

    await page.evaluate(() => sessionStorage.clear())
    await page.unrouteAll()
    await page.goto('about:blank')
    await setup(page)
    await page.goto('/#dashboard')
    await expect(page.locator('main.application-content h1').first()).toBeVisible()
    await page.getByRole('button', { name: /^Notifications, / }).click()
    await expect(page.getByRole('dialog').or(page.getByRole('region', { name: /Notifications/ })).first()).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    await page.keyboard.press('Escape')
    await page.locator('.profile-menu summary').click()
    const menu = await page.locator('.profile-menu .profile-actions').boundingBox()
    expect(menu!.x).toBeGreaterThanOrEqual(0)
    expect(menu!.x + menu!.width).toBeLessThanOrEqual(width)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  })
}
