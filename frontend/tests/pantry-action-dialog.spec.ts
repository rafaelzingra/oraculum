import { expect, test, type Page } from '@playwright/test'
import { openPantry } from './helpers'

// Feature 072: as ações da Despensa abrem numa janela compacta (CalendarDayDialog compact).

type Status = 'in_stock' | 'running_low' | 'out_of_stock'
const item = (n: number, name: string, status: Status) => ({
  productId: `00000000-0000-4000-8000-0000000007${String(n).padStart(2, '0')}`, name, category: 'pantry_staples',
  unit: 'quilograma', status, adjusted: false, lastPurchaseDate: '2026-12-01',
})
const rice = item(1, 'Rice', 'in_stock')
const beans = item(2, 'Beans', 'running_low')

type Options = { width?: number; adjust?: 'ok' | 'fail'; delay?: number; failAfter?: number; remove?: 'ok' | 'fail'; items?: ReturnType<typeof item>[] }

async function setup(page: Page, options: Options = {}) {
  const state = { requests: [] as string[], items: options.items ?? [rice, beans] }
  await page.setViewportSize({ width: options.width ?? 360, height: 740 })
  await page.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (r) => r.fulfill({ json: { id: 'user', email: 'person@example.com' } }))
  await page.route('**/families/me', (r) => r.fulfill({ json: { id: 'family', name: 'Family' } }))
  await page.route('**/families/me/members', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/products', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/stores', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/purchases', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list/suggestions', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/pantry', (r) => r.fulfill({ json: state.items }))
  await page.route('**/families/me/pantry/products/*/adjustment', async (r) => {
    state.requests.push('adjust')
    if (options.delay) await new Promise((resolve) => setTimeout(resolve, options.delay))
    if (options.adjust === 'fail') return r.fulfill({ status: 500, json: {} })
    const id = r.request().url().split('/products/')[1].split('/')[0]
    const body = r.request().postDataJSON() as { action: string }
    const found = state.items.find((entry) => entry.productId === id)!
    const next = { ...found, status: body.action === 'ran_out' ? 'out_of_stock' as Status : 'in_stock' as Status, adjusted: true }
    state.items = state.items.map((entry) => (entry.productId === id ? next : entry))
    return r.fulfill({ json: next })
  })
  await page.route('**/families/me/pantry/products/*/removal', async (r) => {
    state.requests.push('remove')
    if (options.delay) await new Promise((resolve) => setTimeout(resolve, options.delay))
    return r.fulfill({ status: options.remove === 'fail' ? 500 : 204, json: {} })
  })
  await page.goto('/')
  await openPantry(page)
  return state
}

const dialog = (page: Page) => page.getByRole('dialog')
const riceCard = (page: Page) => page.getByRole('button', { name: /^Rice, / })
const noHorizontalScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)

test.describe('pantry action dialog', () => {
  test('opens with the name as title and only the three buttons', async ({ page }) => {
    await setup(page)
    await riceCard(page).click()
    await expect(dialog(page)).toHaveAccessibleName('Rice')
    await expect(dialog(page).getByRole('heading', { name: 'Rice' })).toBeFocused()
    await expect(dialog(page).getByRole('button')).toHaveCount(4)
    await expect(dialog(page)).not.toContainText('Pantry Staples')
    await expect(dialog(page)).not.toContainText('Last purchase')
    await expect(dialog(page)).not.toContainText('Adjusted manually')
    expect(await noHorizontalScroll(page)).toBe(true)
    expect((await dialog(page).boundingBox())!.height).toBeLessThanOrEqual(200)
  })

  for (const [width, theme] of [[360, 'light'], [1440, 'light'], [360, 'dark'], [1440, 'dark']] as const) {
    test(`has no horizontal scroll and stays compact at ${width}px, ${theme} theme`, async ({ page }) => {
      await setup(page, { width })
      await page.evaluate((value) => document.documentElement.setAttribute('data-theme', value), theme)
      await riceCard(page).click()
      expect(await noHorizontalScroll(page)).toBe(true)
      expect((await dialog(page).boundingBox())!.width).toBeLessThanOrEqual(320)
    })
  }

  test('Ran out closes the dialog, updates the card and returns focus to it', async ({ page }) => {
    await setup(page)
    await riceCard(page).click()
    await dialog(page).getByRole('button', { name: 'Ran out of Rice' }).click()
    await expect(dialog(page)).toHaveCount(0)
    await expect(riceCard(page)).toContainText('Out of stock')
    await expect(riceCard(page)).toBeFocused()
  })

  test('Still have closes the dialog and Remove shows the notice with Undo', async ({ page }) => {
    await setup(page)
    await page.getByRole('button', { name: /^Beans, / }).click()
    await dialog(page).getByRole('button', { name: 'Still have Beans' }).click()
    await expect(dialog(page)).toHaveCount(0)
    await expect(page.getByRole('button', { name: /^Beans, / })).toContainText('In stock')
    await riceCard(page).click()
    await dialog(page).getByRole('button', { name: 'Remove Rice from pantry' }).click()
    await expect(dialog(page)).toHaveCount(0)
    await expect(page.getByText('Removed Rice')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Undo' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Pantry' })).toBeFocused()
  })

  test('closing by backdrop, the X button and Esc sends no request and keeps scroll', async ({ page }) => {
    const many = Array.from({ length: 30 }, (_, index) => item(index + 10, `Product ${String(index + 1).padStart(2, '0')}`, 'in_stock'))
    const state = await setup(page, { items: many })
    const target = page.getByRole('button', { name: /^Product 15, / })
    await target.scrollIntoViewIfNeeded()
    const scrolled = await page.evaluate(() => window.scrollY)
    expect(scrolled).toBeGreaterThan(0)
    for (const close of [
      () => page.mouse.click(5, 5),
      () => dialog(page).getByRole('button', { name: 'Close' }).click(),
      () => page.keyboard.press('Escape'),
    ]) {
      await target.click()
      await expect(dialog(page)).toBeVisible()
      await close()
      await expect(dialog(page)).toHaveCount(0)
      expect(await page.evaluate(() => window.scrollY)).toBe(scrolled)
      await expect(target).toBeFocused()
    }
    expect(state.requests).toEqual([])
  })

  test('an action keeps the page scroll position', async ({ page }) => {
    const many = Array.from({ length: 30 }, (_, index) => item(index + 10, `Product ${String(index + 1).padStart(2, '0')}`, 'in_stock'))
    await setup(page, { items: many })
    const target = page.getByRole('button', { name: /^Product 15, / })
    await target.scrollIntoViewIfNeeded()
    const scrolled = await page.evaluate(() => window.scrollY)
    expect(scrolled).toBeGreaterThan(0)
    await target.click()
    await dialog(page).getByRole('button', { name: 'Ran out of Product 15' }).click()
    await expect(dialog(page)).toHaveCount(0)
    expect(await page.evaluate(() => window.scrollY)).toBe(scrolled)
  })

  test('the phone back button closes the dialog without changing data', async ({ page }) => {
    const state = await setup(page)
    await riceCard(page).click()
    await expect(dialog(page)).toBeVisible()
    await page.goBack()
    await expect(dialog(page)).toHaveCount(0)
    await expect(riceCard(page)).toContainText('In stock')
    expect(state.requests).toEqual([])
  })

  test('a failed action keeps the dialog with the message and enabled buttons; reopening clears it', async ({ page }) => {
    await setup(page, { adjust: 'fail' })
    await riceCard(page).click()
    await dialog(page).getByRole('button', { name: 'Ran out of Rice' }).click()
    await expect(dialog(page)).toContainText('Could not save the adjustment. Try again.')
    for (const button of await dialog(page).getByRole('button').all()) await expect(button).toBeEnabled()
    await page.keyboard.press('Escape')
    await expect(dialog(page)).toHaveCount(0)
    await riceCard(page).click()
    await expect(dialog(page)).toBeVisible()
    await expect(dialog(page)).not.toContainText('Could not save')
  })

  test('buttons are disabled during the action and only one request is sent', async ({ page }) => {
    const state = await setup(page, { delay: 600 })
    await riceCard(page).click()
    const ranOut = dialog(page).getByRole('button', { name: 'Ran out of Rice' })
    await ranOut.click()
    await expect(ranOut).toBeDisabled()
    await expect(dialog(page).getByRole('button', { name: 'Still have Rice' })).toBeDisabled()
    await expect(dialog(page).getByRole('button', { name: 'Remove Rice from pantry' })).toBeDisabled()
    await expect(riceCard(page)).toContainText('Out of stock')
    expect(state.requests).toEqual(['adjust'])
  })

  test('closing during the action lets it finish without reopening the dialog', async ({ page }) => {
    await setup(page, { delay: 600 })
    await riceCard(page).click()
    await dialog(page).getByRole('button', { name: 'Ran out of Rice' }).click()
    await page.keyboard.press('Escape')
    await expect(dialog(page)).toHaveCount(0)
    await expect(riceCard(page)).toContainText('Out of stock')
    await expect(dialog(page)).toHaveCount(0)
  })

  test('an action that fails after the dialog was closed leaves no message when reopened', async ({ page }) => {
    await setup(page, { adjust: 'fail', delay: 600 })
    await riceCard(page).click()
    await dialog(page).getByRole('button', { name: 'Ran out of Rice' }).click()
    await page.keyboard.press('Escape')
    await expect(dialog(page)).toHaveCount(0)
    await page.waitForTimeout(900)
    await riceCard(page).click()
    await expect(dialog(page)).toBeVisible()
    await expect(dialog(page)).not.toContainText('Could not save')
    await expect(dialog(page).getByRole('button', { name: 'Ran out of Rice' })).toBeEnabled()
  })

  test('switching the language with the dialog open updates the texts', async ({ page }) => {
    await setup(page)
    await riceCard(page).click()
    await page.getByRole('button', { name: /^Language EN\. Switch to PT/ }).dispatchEvent('click')
    await expect(dialog(page).getByRole('button', { name: 'Acabou' })).toBeVisible()
  })
})

test('with a status filter, an adjustment that removes the card moves focus to the page title', async ({ page }) => {
  await setup(page)
  await page.getByRole('group', { name: 'Filter by status' }).getByRole('button', { name: /^Running low/ }).click()
  await page.getByRole('button', { name: /^Beans, / }).click()
  await dialog(page).getByRole('button', { name: 'Still have Beans' }).click()
  await expect(dialog(page)).toHaveCount(0)
  await expect(page.getByRole('button', { name: /^Beans, / })).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Pantry', level: 1 })).toBeFocused()
})
