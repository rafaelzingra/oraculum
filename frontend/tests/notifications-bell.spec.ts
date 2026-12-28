import { expect, test, type Locator, type Page } from '@playwright/test'

// Feature 047: sino de notificações (mocks). A data fica no futuro próximo por feriados "daqui a pouco".
const day = (offset: number) => {
  const base = new Date(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date()) + 'T12:00:00Z')
  base.setUTCDate(base.getUTCDate() + offset)
  return base.toISOString().slice(0, 10)
}
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const holiday = (offset: number, title: string) => ({ date: day(offset), kind: 'HOLIDAY', title })
const pantryItem = (n: number, status: string) => ({
  productId: id(n), name: `Item ${n}`, category: 'pantry_staples', unit: 'unidade', status, adjusted: false, lastPurchaseDate: '2026-01-01',
})

type Options = {
  width?: number
  language?: 'en' | 'pt'
  special?: unknown[]
  pantry?: unknown[]
  suggestions?: unknown[]
  list?: unknown[]
  reads?: string[]
  readsStatus?: number
  putStatus?: number
}

async function setup(page: Page, options: Options = {}) {
  const state = { special: options.special ?? [], pantry: options.pantry ?? [], reads: [...(options.reads ?? [])], puts: [] as string[][], readsStatus: options.readsStatus ?? 200, putStatus: options.putStatus ?? 204 }
  await page.setViewportSize({ width: options.width ?? 360, height: 800 })
  await page.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (r) => r.fulfill({ json: { id: 'user', email: 'person@example.com', language: options.language ?? 'en' } }))
  await page.route('**/families/me', (r) => r.fulfill({ json: { id: 'family', name: 'Family' } }))
  await page.route('**/families/me/members', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/calendar', (r) => r.fulfill({ json: { connected: true, reconnectRequired: false, notShared: [] } }))
  await page.route('**/families/me/calendar/events**', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/calendar/special-dates**', (r) => r.fulfill({ json: state.special }))
  await page.route('**/families/me/bill-reminders', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/pantry', (r) => r.fulfill({ json: state.pantry }))
  await page.route('**/families/me/shopping-list/suggestions', (r) => r.fulfill({ json: options.suggestions ?? [] }))
  await page.route('**/families/me/shopping-list', (r) => r.fulfill({ json: options.list ?? [] }))
  await page.route('**/users/me/notification-reads', async (r) => {
    if (r.request().method() === 'PUT') {
      if (state.putStatus === 204) {
        const keys = (r.request().postDataJSON() as { keys: string[] }).keys
        state.puts.push(keys)
        state.reads.push(...keys)
      }
      return r.fulfill({ status: state.putStatus, json: state.putStatus === 204 ? undefined : {} })
    }
    return state.readsStatus === 200 ? r.fulfill({ json: { keys: state.reads } }) : r.fulfill({ status: state.readsStatus, json: {} })
  })
  await page.goto('/#family')
  return state
}

const bell = (page: Page) => page.getByRole('button', { name: /^Notifications, |^Notificações, / })
const panel = (page: Page) => page.getByRole('region', { name: /Notifications|Notificações/ })
const noHorizontalScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
async function expectTouchTarget(locator: Locator) {
  const box = await locator.boundingBox()
  expect(box!.height).toBeGreaterThanOrEqual(44)
  expect(box!.width).toBeGreaterThanOrEqual(44)
}

test('shows the unread count, caps it at 9+ and hides it at zero', async ({ page }) => {
  await setup(page, { pantry: [pantryItem(1, 'out_of_stock'), pantryItem(2, 'running_low'), pantryItem(3, 'in_stock')] })
  await expect(page.getByTestId('notification-badge')).toHaveText('2')
  await expect(bell(page)).toHaveAccessibleName('Notifications, 2 unread')

  const many = await page.context().newPage()
  await setup(many, { pantry: Array.from({ length: 12 }, (_, index) => pantryItem(index + 1, 'out_of_stock')) })
  await expect(many.getByTestId('notification-badge')).toHaveText('9+')

  const none = await page.context().newPage()
  await setup(none)
  await expect(bell(none)).toHaveAccessibleName('Notifications, none unread')
  await expect(none.getByTestId('notification-badge')).toHaveCount(0)
})

test('opens, closes on outside click and on Escape', async ({ page }) => {
  await setup(page, { width: 1280, pantry: [pantryItem(1, 'out_of_stock')] })
  await expect(bell(page)).toHaveAttribute('aria-expanded', 'false')
  await bell(page).click()
  await expect(bell(page)).toHaveAttribute('aria-expanded', 'true')
  await expect(panel(page)).toBeVisible()
  await page.mouse.click(500, 500)
  await expect(panel(page)).toHaveCount(0)
  await bell(page).click()
  await page.keyboard.press('Escape')
  await expect(panel(page)).toHaveCount(0)
  await expect(bell(page)).toBeFocused()
})

test('tapping a notice goes to its destination and marks it read', async ({ page }) => {
  const state = await setup(page, { pantry: [pantryItem(1, 'out_of_stock')], special: [holiday(2, 'Fest')] })
  await bell(page).click()
  await page.getByRole('link', { name: /Fest/ }).click()
  await expect(page).toHaveURL(/#calendar$/)
  await expect(panel(page)).toHaveCount(0)
  // Feature 060: o aviso com data abre a janela do dia por cima do calendário.
  await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click()
  await expect(page.getByTestId('notification-badge')).toHaveText('1')
  expect(state.puts).toEqual([[`special:${day(2)}:HOLIDAY:Fest`]])
  await bell(page).click()
  await expect(page.getByRole('link', { name: /Fest/ })).toHaveAttribute('data-read', 'true')
  await page.getByRole('link', { name: /Item 1 ran out/ }).click()
  await expect(page).toHaveURL(/#pantry$/)
  await expect(page.getByTestId('notification-badge')).toHaveCount(0)
})

test('Mark all as read sends the unread keys and is disabled with none', async ({ page }) => {
  const state = await setup(page, { pantry: [pantryItem(1, 'out_of_stock'), pantryItem(2, 'running_low')] })
  await bell(page).click()
  const all = page.getByRole('button', { name: 'Mark all as read' })
  await all.click()
  await expect(all).toBeDisabled()
  await expect(page.getByTestId('notification-badge')).toHaveCount(0)
  expect(state.puts.flat()).toHaveLength(2)
})

test('undoes the read mark when the server refuses', async ({ page }) => {
  await setup(page, { pantry: [pantryItem(1, 'out_of_stock')], putStatus: 500 })
  await bell(page).click()
  await page.getByRole('button', { name: 'Mark all as read' }).click()
  await expect(page.getByText('Could not mark as read.')).toBeVisible()
  await expect(page.getByTestId('notification-badge')).toHaveText('1')
})

test('shows the empty state', async ({ page }) => {
  await setup(page)
  await bell(page).click()
  await expect(page.getByText('No notifications for now.')).toBeVisible()
})

test('shows the error state and recovers with Try again', async ({ page }) => {
  const state = await setup(page, { pantry: [pantryItem(1, 'out_of_stock')], readsStatus: 500 })
  await bell(page).click()
  await expect(page.getByText('Could not load notifications.')).toBeVisible()
  state.readsStatus = 200
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.getByRole('link', { name: /Item 1 ran out/ })).toBeVisible()
})

test('refreshes when the tab becomes visible again', async ({ page }) => {
  const state = await setup(page)
  await expect(page.getByTestId('notification-badge')).toHaveCount(0)
  state.pantry.push(pantryItem(1, 'out_of_stock'))
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  await expect(page.getByTestId('notification-badge')).toHaveText('1')
})

for (const language of ['en', 'pt'] as const) {
  test(`fits 360px with 44px targets in ${language}`, async ({ page }) => {
    await setup(page, { language, pantry: Array.from({ length: 12 }, (_, index) => pantryItem(index + 1, 'out_of_stock')), special: [holiday(1, 'Um feriado com um nome bem comprido para testar a quebra de linha')] })
    await expectTouchTarget(bell(page))
    await bell(page).click()
    await expect(panel(page)).toBeVisible()
    await expectTouchTarget(panel(page).getByRole('button').first())
    await expectTouchTarget(panel(page).getByRole('link').first())
    expect(await noHorizontalScroll(page)).toBe(true)
    const box = await panel(page).boundingBox()
    expect(box!.x).toBeGreaterThanOrEqual(0)
    expect(box!.x + box!.width).toBeLessThanOrEqual(360)
  })
}

test('the panel is at most 360px wide on desktop', async ({ page }) => {
  await setup(page, { width: 1280, pantry: [pantryItem(1, 'out_of_stock')] })
  await bell(page).click()
  const box = await panel(page).boundingBox()
  expect(box!.width).toBeLessThanOrEqual(360)
})

test('hides the count after a successful load followed by a failed refresh', async ({ page }) => {
  const state = await setup(page, { pantry: [pantryItem(1, 'out_of_stock')] })
  await expect(page.getByTestId('notification-badge')).toHaveText('1')
  state.readsStatus = 500
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  await expect(page.getByTestId('notification-badge')).toHaveCount(0)
  await expect(bell(page)).toHaveAccessibleName('Notifications, none unread')
})

test('shows the relative date on list notices and a date label on facts, in both languages', async ({ page }) => {
  await setup(page, {
    pantry: [pantryItem(1, 'out_of_stock')],
    list: [{ id: id(9), productId: id(8), name: 'Milk', category: 'pantry_staples', unit: 'unidade', status: 'necessary', fixed: false, addedByMe: false, addedByEmail: 'a@b.c', addedAt: new Date(Date.now() - 3 * 24 * 3600 * 1000).toISOString() }],
    special: [holiday(0, 'Today fest'), holiday(1, 'Next fest'), holiday(3, 'Later fest')],
  })
  await bell(page).click()
  await expect(page.getByRole('link', { name: /A added Milk to the shopping list · [23] days ago/ })).toBeVisible()
  // A data fica na segunda linha (Feature 060); aqui interessa a primeira.
  const titles = await panel(page).getByRole('link').allInnerTexts()
  expect(titles.map((text) => text.replace(/^Unread:\s*/, '').trim().split('\n')[0])).toEqual([
    'Today fest · today', 'Item 1 ran out', 'Next fest · tomorrow', 'Later fest · in 3 days', expect.stringMatching(/Milk/),
  ])
  await expect(page.getByRole('link', { name: /Next fest/ }).locator('.notification-item__date')).toHaveText(/^[A-Z][a-z]{2}, \d{2}\/\d{2}$/)
  await expect(page.getByRole('link', { name: /Milk/ }).locator('.notification-item__date')).toHaveCount(0)
  const pt = await page.context().newPage()
  await setup(pt, { language: 'pt', pantry: [pantryItem(1, 'out_of_stock')], special: [holiday(1, 'Festa')] })
  await bell(pt).click()
  await expect(pt.getByRole('link', { name: /Item 1 acabou/ })).toBeVisible()
  await expect(pt.getByRole('link', { name: /Festa · amanhã/ })).toBeVisible()
})

test('re-reads every 5 minutes only with the tab visible, silently, and keeps the list on failure', async ({ page }) => {
  await page.clock.install()
  let gets = 0
  page.on('request', (request) => {
    if (request.method() === 'GET' && request.url().includes('notification-reads')) gets += 1
  })
  const state = await setup(page, { pantry: [pantryItem(1, 'out_of_stock')] })
  await expect(page.getByTestId('notification-badge')).toHaveText('1')
  await bell(page).click()
  await expect(page.getByRole('link', { name: /Item 1 ran out/ })).toBeVisible()
  const before = gets

  state.pantry.push(pantryItem(2, 'out_of_stock'))
  await page.clock.runFor(5 * 60 * 1000)
  await expect(page.getByRole('link', { name: /Item 2 ran out/ })).toBeVisible()
  await expect(page.getByText('Loading notifications...')).toHaveCount(0)
  expect(gets).toBe(before + 1)

  state.readsStatus = 500
  await page.clock.runFor(5 * 60 * 1000)
  await expect.poll(() => gets).toBe(before + 2)
  await expect(page.getByRole('link', { name: /Item 2 ran out/ })).toBeVisible()
  await expect(page.getByText('Could not load notifications.')).toHaveCount(0)

  await page.evaluate(() => Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }))
  await page.clock.runFor(5 * 60 * 1000)
  await page.waitForTimeout(300)
  expect(gets).toBe(before + 2)
})

// Feature 081: avisos de lista agrupados por pessoa e dia.
const groupItem = (n: number, email = 'marina.silva@example.com') => ({
  id: id(100 + n), productId: id(200 + n), name: `Product ${n}`, category: 'pantry_staples', unit: 'unidade', status: 'necessary', fixed: false,
  addedByMe: false, addedByEmail: email, addedAt: new Date(Date.now() - n * 60 * 1000).toISOString(),
})

test('a group of eight list items is one unread notice, saves all eight keys and shows no full email', async ({ page }) => {
  const list = Array.from({ length: 8 }, (_, index) => groupItem(index))
  const state = await setup(page, { list })
  await expect(page.getByTestId('notification-badge')).toHaveText('1')
  await bell(page).click()
  const link = page.getByRole('link', { name: /Marina added 8 items to the list/ })
  await expect(link).toBeVisible()
  await expect(panel(page)).not.toContainText('marina.silva@example.com')
  await link.click()
  await expect.poll(() => state.puts.flat().length).toBe(8)
  await expect(page).toHaveURL(/#shopping-list/)
  await expect(page.getByTestId('notification-badge')).toHaveCount(0)
})

test('mark all saves the keys of every item in the group', async ({ page }) => {
  const state = await setup(page, { list: [groupItem(0), groupItem(1), groupItem(2)] })
  await bell(page).click()
  await page.getByRole('button', { name: /Mark all|Marcar todos/ }).click()
  await expect.poll(() => state.puts.flat().length).toBe(3)
  expect(state.puts.flat().every((key) => key.startsWith('list:'))).toBe(true)
})

const groupKey = (item: ReturnType<typeof groupItem>) => `list:${item.id}:${item.addedAt}`

test('tapping a partly read group saves only the unread keys', async ({ page }) => {
  const list = Array.from({ length: 8 }, (_, index) => groupItem(index))
  const state = await setup(page, { list, reads: list.slice(0, 5).map(groupKey) })
  await bell(page).click()
  const link = page.getByRole('link', { name: /Marina added 3 items to the list/ })
  await expect(link).toBeVisible()
  await link.click()
  await expect.poll(() => state.puts.flat().length).toBe(3)
  expect(state.puts.flat().sort()).toEqual(list.slice(5).map(groupKey).sort())
})

test('mark all does not save the keys of a group that is already partly read', async ({ page }) => {
  const list = [groupItem(0), groupItem(1), groupItem(2)]
  const state = await setup(page, { list, reads: list.slice(0, 2).map(groupKey) })
  await bell(page).click()
  await page.getByRole('button', { name: /Mark all/ }).click()
  await expect.poll(() => state.puts.flat().length).toBe(1)
  expect(state.puts.flat()).toEqual([groupKey(list[2])])
})

test('new items after a read group bring it back as unread with the count of the new ones', async ({ page }) => {
  const list = [groupItem(0), groupItem(1), groupItem(2)]
  await setup(page, { list, reads: list.map(groupKey) })
  await expect(page.getByTestId('notification-badge')).toHaveCount(0)
  list.push(groupItem(3), groupItem(4))
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  await expect(page.getByTestId('notification-badge')).toHaveText('1')
  await bell(page).click()
  await expect(page.getByRole('link', { name: /Marina added 2 items to the list/ })).toBeVisible()
})

test('a failed save of a group keeps the panel open and the notice unread', async ({ page }) => {
  const list = [groupItem(0), groupItem(1)]
  const state = await setup(page, { list })
  state.putStatus = 500
  await bell(page).click()
  await page.getByRole('link', { name: /Marina added 2 items to the list/ }).click()
  await expect(panel(page)).toBeVisible()
  await expect(page).not.toHaveURL(/#shopping-list/)
  await expect(page.getByTestId('notification-badge')).toHaveText('1')
})

test('middle click on a group saves every key without navigating', async ({ page }) => {
  const list = [groupItem(0), groupItem(1), groupItem(2)]
  const state = await setup(page, { list })
  await bell(page).click()
  await page.getByRole('link', { name: /Marina added 3 items to the list/ }).click({ button: 'middle' })
  await expect.poll(() => state.puts.flat().length).toBe(3)
  await expect(page).not.toHaveURL(/#shopping-list/)
})
