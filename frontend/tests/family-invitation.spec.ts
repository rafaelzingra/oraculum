import { expect, test, type Page, type Route } from '@playwright/test'

const token = 'AbCdEfGhIjKlMnOpQrStUvWxYz0123456789-_AbCdE'
const expiresAt = '2026-12-19T15:00:00Z'
const owner = { email: 'owner@example.com' }

type Options = {
  users?: (route: Route) => Promise<void>
  active?: (route: Route) => Promise<void>
  generate?: (route: Route) => Promise<void>
}

async function setup(page: Page, options: Options = {}) {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (r) => r.fulfill({ json: { id: 'user', email: owner.email } }))
  await page.route('**/families/me', (r) => r.fulfill({ json: { id: 'family', name: 'Silva' } }))
  await page.route('**/families/me/members', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/users', (r) => options.users ? options.users(r) : r.fulfill({ json: [owner] }))
  await page.route('**/families/me/invitations/active', (r) => options.active ? options.active(r) : r.fulfill({ json: { invitation: null } }))
  let posts = 0
  await page.route('**/families/me/invitations', (r) => {
    posts++
    return options.generate ? options.generate(r) : r.fulfill({ status: 201, json: { token, expiresAt } })
  })
  await page.goto('/#family')
  await expect(page.getByRole('heading', { name: 'People with access' })).toBeVisible()
  return { posts: () => posts }
}

async function expectNoHorizontalScroll(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
}

test.describe('US1 — generate an invitation', () => {
  test('generates the link, copies it and shows who has access', async ({ page, context, baseURL }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    const { posts } = await setup(page)
    await expect(page.locator('.access-list')).toContainText(owner.email)

    await page.getByRole('button', { name: 'Invite person' }).click()
    const link = `${baseURL}/#invite=${token}`
    await expect(page.getByLabel('Invitation link')).toHaveValue(link)
    await expect(page.getByText(/Valid until .+, for one person\. The link is shown only now\./)).toBeVisible()
    await expectNoHorizontalScroll(page)

    await page.getByRole('button', { name: 'Copy link' }).click()
    await expect(page.getByText('Link copied.')).toBeVisible()
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(link)
    expect(posts()).toBe(1)
  })
})
