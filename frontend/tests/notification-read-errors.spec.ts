import { expect, test, type Page } from '@playwright/test'

// Feature 060: o sino espera a gravação do lido antes de fechar e navegar (mocks).
const item = (n: number) => ({
  productId: `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`, name: `Item ${n}`, category: 'pantry_staples',
  unit: 'unidade', status: 'out_of_stock', adjusted: false, lastPurchaseDate: '2026-01-01',
})

async function setup(page: Page, putStatus = 204, list: unknown[] = []) {
  const state = { putStatus, puts: 0, keys: [] as string[][], reads: [] as string[], hold: null as Promise<void> | null }
  await page.setViewportSize({ width: 360, height: 800 })
  // No contexto, para valer também na aba aberta com Ctrl, Shift ou botão do meio.
  const context = page.context()
  await context.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
  await context.route('**/auth/me', (r) => r.fulfill({ json: { id: 'user', email: 'person@example.com' } }))
  await context.route('**/families/me', (r) => r.fulfill({ json: { id: 'family', name: 'Family' } }))
  await context.route('**/families/me/members', (r) => r.fulfill({ json: [] }))
  await context.route('**/families/me/calendar/events**', (r) => r.fulfill({ json: [] }))
  await context.route('**/families/me/calendar/special-dates**', (r) => r.fulfill({ json: [] }))
  await context.route('**/families/me/bill-reminders', (r) => r.fulfill({ json: [] }))
  await context.route('**/families/me/pantry', (r) => r.fulfill({ json: [item(1), item(2)] }))
  await context.route('**/families/me/shopping-list/suggestions', (r) => r.fulfill({ json: [] }))
  await context.route('**/families/me/shopping-list', (r) => r.fulfill({ json: list }))
  await context.route('**/users/me/notification-reads', async (r) => {
    if (r.request().method() !== 'PUT') return r.fulfill({ json: { keys: state.reads } })
    await state.hold
    state.puts += 1
    if (state.putStatus !== 204) return r.fulfill({ status: state.putStatus, json: {} })
    const keys = (r.request().postDataJSON() as { keys: string[] }).keys
    state.keys.push(keys)
    state.reads.push(...keys)
    return r.fulfill({ status: 204 })
  })
  await page.goto('/#family')
  await expect(page.getByTestId('notification-badge')).toHaveText(String(2 + (list.length > 0 ? 1 : 0)))
  await bell(page).click()
  return state
}

const bell = (page: Page) => page.getByRole('button', { name: /^Notifications, / })
const panel = (page: Page) => page.getByRole('region', { name: 'Notifications' })
const notice = (page: Page, n: number) => page.getByRole('link', { name: new RegExp(`Item ${n} ran out`) })
const failure = (page: Page) => page.getByText('Could not mark as read.')

function hold(state: { hold: Promise<void> | null }) {
  let release = () => {}
  state.hold = new Promise<void>((resolve) => { release = resolve })
  return () => release()
}

test('a refused write keeps the panel open with the message, and tapping again clears it', async ({ page }) => {
  const state = await setup(page, 500)
  await notice(page, 1).click()
  await expect(failure(page)).toBeVisible()
  await expect(panel(page)).toBeVisible()
  await expect(notice(page, 1)).toHaveAttribute('data-read', 'false')
  await expect(page).toHaveURL(/#settings\/family$/)

  state.putStatus = 204
  const release = hold(state)
  await notice(page, 1).click()
  await expect(failure(page)).toHaveCount(0)
  release()
  await expect(panel(page)).toHaveCount(0)
  await expect(page).toHaveURL(/#pantry$/)
})

test('the panel only closes and navigates after the write, even when tapped twice', async ({ page }) => {
  const state = await setup(page)
  const release = hold(state)
  await notice(page, 1).click()
  await expect(notice(page, 1)).toHaveAttribute('data-read', 'true')
  await notice(page, 1).click()
  await expect(panel(page)).toBeVisible()
  await expect(page).toHaveURL(/#settings\/family$/)
  release()
  await expect(panel(page)).toHaveCount(0)
  await expect(page).toHaveURL(/#pantry$/)
  expect(state.puts).toBe(1)
})

test('closing the panel during the write does not navigate later', async ({ page }) => {
  const state = await setup(page)
  const release = hold(state)
  await notice(page, 1).click()
  await page.keyboard.press('Escape')
  await expect(panel(page)).toHaveCount(0)
  release()
  await expect.poll(() => state.puts).toBe(1)
  await expect(page).toHaveURL(/#settings\/family$/)
})

test('Mark all as read still works and clears the message', async ({ page }) => {
  const state = await setup(page, 500)
  await notice(page, 1).click()
  await expect(failure(page)).toBeVisible()
  state.putStatus = 204
  await page.getByRole('button', { name: 'Mark all as read' }).click()
  await expect(failure(page)).toHaveCount(0)
  await expect(page.getByTestId('notification-badge')).toHaveCount(0)
})

for (const [name, options] of [
  ['Ctrl', { modifiers: ['ControlOrMeta'] }],
  ['Shift', { modifiers: ['Shift'] }],
  ['the middle button', { button: 'middle' }],
] as const) {
  test(`opening with ${name} marks the notice and closes the panel only after the write`, async ({ page }) => {
    const state = await setup(page)
    const release = hold(state)
    const opened = page.context().waitForEvent('page')
    await notice(page, 1).click({ ...options, modifiers: 'modifiers' in options ? [...options.modifiers] : [] })
    await (await opened).close()
    await expect(notice(page, 1)).toHaveAttribute('data-read', 'true')
    await expect(panel(page)).toBeVisible()
    release()
    await expect(panel(page)).toHaveCount(0)
    await expect(page).toHaveURL(/#settings\/family$/)
  })

  test(`opening with ${name} keeps the panel open with the message when the write fails`, async ({ page }) => {
    await setup(page, 500)
    const opened = page.context().waitForEvent('page')
    await notice(page, 1).click({ ...options, modifiers: 'modifiers' in options ? [...options.modifiers] : [] })
    await (await opened).close()
    await expect(failure(page)).toBeVisible()
    await expect(panel(page)).toBeVisible()
  })
}

test('tapping a group twice while its keys are saving waits for the same write and saves each key once', async ({ page }) => {
  const list = [0, 1, 2].map((n) => ({
    id: `00000000-0000-4000-8000-${String(100 + n).padStart(12, '0')}`, productId: `00000000-0000-4000-8000-${String(200 + n).padStart(12, '0')}`,
    name: `Product ${n}`, category: 'pantry_staples', unit: 'unidade', status: 'necessary', fixed: false, addedByMe: false,
    addedByEmail: 'marina@example.com', addedAt: new Date(Date.now() - n * 60000).toISOString(),
  }))
  const state = await setup(page, 204, list)
  const release = hold(state)
  const group = page.getByRole('link', { name: /Marina added 3 items to the list/ })
  await group.click()
  await group.click()
  await expect(panel(page)).toBeVisible()
  release()
  await expect(panel(page)).toHaveCount(0)
  expect(state.puts).toBe(1)
  expect(state.keys.flat()).toHaveLength(3)
})
