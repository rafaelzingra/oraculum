import { expect, test, type Page, type Route } from '@playwright/test'

const token = 'AbCdEfGhIjKlMnOpQrStUvWxYz0123456789-_AbCdE'
const expiresAt = '2026-12-19T15:00:00Z'
const owner = { email: 'owner@example.com' }
const partner = { email: 'partner@example.com' }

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
  await page.goto('/')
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

  test('after reloading, shows the active invitation without the link', async ({ page }) => {
    const { posts } = await setup(page, { active: (r) => r.fulfill({ json: { invitation: { expiresAt } } }) })
    await expect(page.getByText(/An invitation link is active until .+\. The link is shown only when it is created\./)).toBeVisible()
    await expect(page.getByLabel('Invitation link')).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Invite person' })).toHaveCount(0)
    expect(posts()).toBe(0)
  })

  test('with two people with access, offers no invitation', async ({ page }) => {
    const { posts } = await setup(page, { users: (r) => r.fulfill({ json: [owner, partner] }) })
    await expect(page.locator('.access-list')).toContainText(partner.email)
    await expect(page.getByText(/already has 2 people with access, the maximum/)).toBeVisible()
    await expect(page.getByRole('button', { name: 'Invite person' })).toHaveCount(0)
    expect(posts()).toBe(0)
  })

  test('a family that fills up meanwhile reports the limit and refreshes', async ({ page }) => {
    let full = false
    await setup(page, {
      users: (r) => r.fulfill({ json: full ? [owner, partner] : [owner] }),
      generate: (r) => {
        full = true
        return r.fulfill({ status: 409, json: { error: 'Cheia.', code: 'FAMILY_FULL' } })
      },
    })
    await page.getByRole('button', { name: 'Invite person' }).click()
    await expect(page.getByText('Your family already has 2 people with access.', { exact: true })).toBeVisible()
    await expect(page.locator('.access-list')).toContainText(partner.email)
    await expect(page.getByLabel('Invitation link')).toHaveCount(0)
  })

  test('load failures are errors, never an empty list or a missing invitation', async ({ page }) => {
    const { posts } = await setup(page, {
      users: (r) => r.fulfill({ status: 500 }),
      active: (r) => r.fulfill({ status: 500 }),
    })
    await expect(page.getByText('Could not load who has access.')).toBeVisible()
    await expect(page.getByText('Could not load the invitation.')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Invite person' })).toHaveCount(0)
    expect(posts()).toBe(0)
  })

  test('a failed generation is reported without showing a link', async ({ page }) => {
    await setup(page, { generate: (r) => r.fulfill({ status: 500 }) })
    await page.getByRole('button', { name: 'Invite person' }).click()
    await expect(page.getByText('Could not create the invitation link.')).toBeVisible()
    await expect(page.getByLabel('Invitation link')).toHaveCount(0)
  })
})
