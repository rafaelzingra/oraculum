import { expect, test, type Page } from '@playwright/test'

// Feature 052: painel de administração (API simulada).
const at = '2026-12-19T15:00:00Z'
const overview = {
  region: { status: 'ok', readAt: at, value: 'us-east-1' },
  deploy: { status: 'ok', readAt: at, version: '42', deployedAt: '2026-12-18T22:10:00Z' },
  availability: { status: 'ok', readAt: at, last24h: 99.97, last30d: 99.9 },
  lambda: { status: 'ok', readAt: at, invocations: 1200, errors: 3, avgDurationMs: 180.5, coldStarts: null },
  cost: { status: 'ok', readAt: at, spentUsd: 0.12, limitUsd: 1 },
  access: { status: 'ok', readAt: at, since: '2026-12-01', totalLogins: 40, totalPeople: 2,
    days: [{ date: '2026-12-19', logins: 5, people: 2 }, { date: '2026-12-18', logins: 0, people: 0 }] },
}

async function open(page: Page, options: { admin?: boolean; body?: unknown; status?: number; width?: number; dark?: boolean; hash?: string } = {}) {
  await page.setViewportSize({ width: options.width ?? 360, height: 900 })
  if (options.dark) await page.addInitScript(() => window.localStorage.setItem('oraculum.theme', 'dark'))
  const requests: string[] = []
  await page.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (r) => r.fulfill({ json: { id: 'user', email: 'person@example.com', admin: options.admin ?? true } }))
  await page.route('**/families/me/**', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me', (r) => r.fulfill({ json: { id: 'family', name: 'Family' } }))
  await page.route('**/admin/overview', (r) => {
    requests.push(r.request().url())
    return r.fulfill({ status: options.status ?? 200, json: options.body ?? overview })
  })
  await page.goto(options.hash ?? '/#settings/infrastructure')
  return requests
}

test('shows the Infrastructure tab and every block for an admin', async ({ page }) => {
  await open(page, { hash: '/#dashboard', width: 1280 })
  await page.getByRole('link', { name: 'Settings', exact: true }).click()
  await page.getByRole('tab', { name: 'Infrastructure' }).click()
  await expect(page).toHaveURL(/#settings\/infrastructure$/)
  await expect(page.getByRole('heading', { name: 'Administration', level: 2 })).toBeVisible()
  await expect(page.locator('.admin-card').filter({ hasText: 'Region' })).toContainText('us-east-1')
  await expect(page.locator('.admin-card').filter({ hasText: 'Live version' })).toContainText('Version 42')
  const availability = page.locator('.admin-card').filter({ hasText: 'Availability' })
  await expect(availability).toContainText('99.97%')
  await expect(availability).toContainText('99.90%')
  const lambda = page.locator('.admin-card').filter({ hasText: 'Lambda usage' })
  await expect(lambda).toContainText('1,200')
  await expect(lambda).toContainText('180.5 ms')
  await expect(lambda).toContainText('Unavailable')
  await expect(page.locator('.admin-card').filter({ hasText: 'Cost this month' })).toContainText('US$ 0.12')
  await expect(page.locator('.admin-card').filter({ hasText: 'Cost this month' })).toContainText('of US$ 1.00')
  await expect(page.locator('.admin-card').filter({ hasText: 'Access' })).toContainText('40')
  await expect(page.locator('.admin-read-at')).toHaveCount(6)
})

test('hides the Infrastructure tab for a non admin and falls back to Family', async ({ page }) => {
  const requests = await open(page, { admin: false, hash: '/#dashboard', width: 1280 })
  await expect(page.getByRole('link', { name: 'Admin', exact: true })).toHaveCount(0)
  await page.goto('/#administracao')
  await expect(page).toHaveURL(/#settings\/family$/)
  await expect(page.getByRole('tab', { name: 'Infrastructure' })).toHaveCount(0)
  await expect(page.getByRole('tab', { name: 'Family' })).toHaveAttribute('aria-selected', 'true')
  expect(requests).toEqual([])
})

test('an error in one block does not hide the others', async ({ page }) => {
  await open(page, { body: { ...overview, cost: { status: 'error', readAt: at, message: 'unavailable', spentUsd: null, limitUsd: null },
    lambda: { status: 'empty', readAt: at, invocations: null, errors: null, avgDurationMs: null, coldStarts: null } } })
  const cost = page.locator('.admin-card').filter({ hasText: 'Cost this month' })
  await expect(cost.getByRole('alert')).toContainText('Could not read this information right now.')
  await expect(page.locator('.admin-card').filter({ hasText: 'Lambda usage' })).toContainText('No data yet.')
  await expect(page.locator('.admin-card').filter({ hasText: 'Region' })).toContainText('us-east-1')
  await expect(page.locator('.admin-card').filter({ hasText: 'Availability' })).toContainText('99.97%')
})

test('shows a retry when the whole request fails', async ({ page }) => {
  await open(page, { status: 500, body: {} })
  await expect(page.getByRole('alert')).toContainText('Could not load the panel.')
  await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible()
})

for (const dark of [false, true]) {
  test(`fits phone and desktop in the ${dark ? 'dark' : 'light'} theme`, async ({ page }) => {
    await open(page, { dark })
    await expect(page.locator('.admin-card')).toHaveCount(6)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    await page.setViewportSize({ width: 1280, height: 900 })
    await expect(page.locator('.admin-card')).toHaveCount(6)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  })
}
