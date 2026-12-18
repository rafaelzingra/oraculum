import { expect, test, type Page, type Route } from '@playwright/test'

const first = 'AbCdEfGhIjKlMnOpQrStUvWxYz0123456789-_AbCdE'
const second = 'ZyXwVuTsRqPoNmLkJiHgFeDcBa9876543210_-ZyXwV'
const expiresAt = '2026-12-19T15:00:00Z'

async function setup(page: Page, options: { active?: boolean; revoke?: (route: Route) => Promise<void> } = {}) {
  const state = { active: options.active ?? false, posts: 0, deletes: 0 }
  await page.setViewportSize({ width: 360, height: 740 })
  await page.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (r) => r.fulfill({ json: { id: 'user', email: 'owner@example.com' } }))
  await page.route('**/families/me', (r) => r.fulfill({ json: { id: 'family', name: 'Silva' } }))
  await page.route('**/families/me/members', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/users', (r) => r.fulfill({ json: [{ email: 'owner@example.com' }] }))
  await page.route('**/families/me/invitations/active', (r) => {
    if (r.request().method() === 'DELETE') {
      state.deletes++
      if (options.revoke) return options.revoke(r)
      state.active = false
      return r.fulfill({ status: 204 })
    }
    return r.fulfill({ json: { invitation: state.active ? { expiresAt } : null } })
  })
  await page.route('**/families/me/invitations', (r) => {
    state.posts++
    state.active = true
    return r.fulfill({ status: 201, json: { token: state.posts === 1 ? first : second, expiresAt } })
  })
  await page.goto('/#family')
  await expect(page.getByRole('heading', { name: 'People with access' })).toBeVisible()
  return state
}

test.describe('US3 — invalidate an invitation', () => {
  test('invalidating removes the invitation from the screen', async ({ page }) => {
    const state = await setup(page, { active: true })
    await expect(page.getByText(/An invitation link is active until/)).toBeVisible()
    await page.getByRole('button', { name: 'Invalidate' }).click()
    await expect(page.getByText('Invitation invalidated. The link no longer works.')).toBeVisible()
    await expect(page.getByText(/An invitation link is active until/)).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Invite person' })).toBeVisible()
    expect(state.deletes).toBe(1)
    await page.reload()
    await expect(page.getByRole('button', { name: 'Invite person' })).toBeVisible()
  })
})
