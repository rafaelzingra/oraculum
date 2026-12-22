import { expect, test, type Locator, type Page } from '@playwright/test'

test.use({ viewport: { width: 360, height: 740 } })

// Feature 058: avisos, lista e Dashboard sem tantos cartões.
async function setup(page: Page) {
  await page.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (r) => r.fulfill({ json: { id: 'user', email: 'person@example.com' } }))
  await page.route('**/families/me', (r) => r.fulfill({ json: { id: 'family', name: 'Family' } }))
  await page.route('**/families/me/members', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/products', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/stores', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/purchases', (r) => r.fulfill({ json: [] }))
}

for (const theme of ['light', 'dark']) {
  test(`messages are plain lines with a marker in the ${theme} theme`, async ({ page }) => {
    await page.addInitScript((stored) => window.localStorage.setItem('oraculum.theme', stored), theme)
    await setup(page)
    await page.goto('/#shopping-list/manual')
    const messages = page.locator('#register-purchase .message')
    await expect(messages).toHaveCount(2)
    for (const message of await messages.all()) {
      await expect(message).toHaveAttribute('role', 'status')
      await expect(message).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
      await expect(message).toHaveCSS('border-top-width', '0px')
      await expect(message).toHaveCSS('font-size', '12.8px')
      expect(await message.evaluate((el) => getComputedStyle(el, '::before').borderTopLeftRadius)).toBe('50%')
    }
    const [first, second] = [(await messages.nth(0).boundingBox())!, (await messages.nth(1).boundingBox())!]
    expect(second.y - (first.y + first.height)).toBeGreaterThanOrEqual(0)
    expect(second.y - (first.y + first.height)).toBeLessThanOrEqual(8)
  })
}

test('each message tone has its own color', async ({ page }) => {
  await setup(page)
  await page.goto('/#shopping-list/manual')
  const colors = await page.evaluate(() => ['info', 'success', 'warning', 'error'].map((tone) => {
    const note = document.createElement('div')
    note.className = `message message--${tone}`
    document.body.appendChild(note)
    return getComputedStyle(note).color
  }))
  expect(colors).toEqual(['rgb(102, 109, 122)', 'rgb(4, 120, 87)', 'rgb(146, 64, 14)', 'rgb(185, 28, 28)'])
})

const row = (n: number, name: string, status = 'necessary', fixed = false) => ({
  id: `00000000-0000-4000-8000-0000000001${String(n).padStart(2, '0')}`,
  productId: `00000000-0000-4000-8000-0000000002${String(n).padStart(2, '0')}`,
  name, category: 'bakery', unit: 'unidade', status, fixed,
})

async function openList(page: Page, items = [row(1, 'Milk'), row(2, 'Bread')]) {
  await setup(page)
  await page.route('**/families/me/shopping-list/suggestions', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list', (r) => r.fulfill({ json: items }))
  await page.goto('/#shopping-list/list')
  await expect(page.getByRole('button', { name: items[0].name, exact: true })).toBeVisible()
}

/** Arrasto com o dedo: só os eventos de ponteiro, como o navegador os entrega antes do clique. */
async function drag(target: Locator, dx: number, dy = 0, pointerType = 'touch') {
  const init = { pointerType, bubbles: true }
  await target.dispatchEvent('pointerdown', { ...init, clientX: 200, clientY: 300 })
  await target.dispatchEvent('pointerup', { ...init, clientX: 200 + dx, clientY: 300 + dy })
}

test('ten items are short rows with only the name and a check (SC-001)', async ({ page }) => {
  await openList(page, Array.from({ length: 10 }, (_, n) => row(n, `Item ${n}`, 'necessary', n === 0)))
  const rows = page.getByRole('region', { name: 'Needed items' }).getByRole('listitem')
  await expect(rows).toHaveCount(10)
  for (const item of await rows.all()) {
    await expect(item).toHaveText(/^Item \d$/, { useInnerText: true })
    await expect(item).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
    expect((await item.boundingBox())!.height).toBeLessThanOrEqual(52)
    const check = (await item.locator('.shopping-row-check').boundingBox())!
    const name = (await item.locator('.shopping-row-name').boundingBox())!
    expect(check.width).toBeGreaterThanOrEqual(44)
    expect(check.height).toBeGreaterThanOrEqual(44)
    expect(check.x).toBeGreaterThan(name.x)
  }
})

test('a long name wraps without pushing the check out', async ({ page }) => {
  await openList(page, [row(1, 'Extraordinarilylongproductnamewithoutanyspaceatallinthemiddle of the shelf')])
  const check = (await page.locator('.shopping-row-check').boundingBox())!
  expect(check.x + check.width).toBeLessThanOrEqual(360)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
})

test('the name opens one menu at a time and Escape returns the focus', async ({ page }) => {
  await openList(page)
  const milk = page.getByRole('button', { name: 'Milk', exact: true })
  const bread = page.getByRole('button', { name: 'Bread', exact: true })
  await milk.focus()
  await page.keyboard.press('Enter')
  await expect(milk).toHaveAttribute('aria-expanded', 'true')
  await expect(page.getByRole('button', { name: 'Mark as fixed Milk' })).toBeVisible()
  await bread.click()
  await expect(milk).toHaveAttribute('aria-expanded', 'false')
  await expect(page.getByRole('button', { name: 'Mark as fixed Milk' })).toBeHidden()
  await page.getByRole('button', { name: 'Remove Bread from shopping list' }).focus()
  await page.keyboard.press('Escape')
  await expect(bread).toHaveAttribute('aria-expanded', 'false')
  await expect(bread).toBeFocused()
  await expect(page.getByRole('checkbox', { name: 'Complete Bread' })).not.toBeChecked()
})

test('a horizontal swipe opens the menu without marking the item', async ({ page }) => {
  await openList(page)
  const milk = page.getByRole('button', { name: 'Milk', exact: true })
  await drag(milk, 5, -90)
  await drag(milk, -90, 0, 'mouse')
  await expect(milk).toHaveAttribute('aria-expanded', 'false')
  await drag(milk, -90)
  // O clique que segue o gesto é ignorado: o menu continua aberto.
  await milk.dispatchEvent('click')
  await expect(milk).toHaveAttribute('aria-expanded', 'true')
  await expect(page.getByRole('checkbox', { name: 'Complete Milk' })).not.toBeChecked()
  await milk.click()
  await expect(milk).toHaveAttribute('aria-expanded', 'false')
})

test('the four summary cards form a compact 2 by 2 grid and Today shows without scrolling (SC-002)', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-13T15:00:00Z'))
  await setup(page)
  await page.route('**/families/me/members', (r) => r.fulfill({ json: [{ id: '00000000-0000-4000-8000-000000000401', name: 'Ana', responsible: true, primary: true, gender: 'UNSPECIFIED' }] }))
  await page.route('**/families/me/shopping-list', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/pantry', (r) => r.fulfill({ status: 500, body: '' }))
  await page.route('**/families/me/calendar/events?*', (r) => r.fulfill({ status: 404, json: { code: 'CALENDAR_NOT_CONNECTED' } }))
  await page.route('**/families/me/calendar/special-dates?*', (r) => r.fulfill({ json: [{ date: '2026-12-13', kind: 'HOLIDAY', title: 'Family day' }] }))
  await page.route('**/families/me/bill-reminders', (r) => r.fulfill({ json: [] }))
  await page.goto('/')
  const cards = page.locator('.dashboard-cards .stat-card')
  await expect(cards).toHaveCount(4)
  await expect(page.locator('.dashboard-cards').getByRole('button', { name: 'Try again' })).toBeVisible()
  await expect(page.locator('.dashboard-cards').getByText('Not connected')).toBeVisible()
  await expect(page.locator('.dashboard-cards').getByRole('status')).toHaveCount(0)
  const boxes = await cards.evaluateAll((list) => list.map((card) => card.getBoundingClientRect().toJSON() as DOMRect))
  expect(boxes[0].y).toBe(boxes[1].y)
  expect(boxes[2].y).toBe(boxes[3].y)
  expect(boxes[0].x).toBeLessThan(boxes[1].x)
  expect(boxes[2].y).toBeGreaterThan(boxes[0].y)
  expect((await page.locator('.dashboard-cards').boundingBox())!.height).toBeLessThanOrEqual(300)
  const title = (await page.locator('.dashboard-today h2').boundingBox())!
  const bar = (await page.locator('#application-navigation').boundingBox())!
  expect(title.y + title.height).toBeLessThanOrEqual(bar.y)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
})
