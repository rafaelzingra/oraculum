import { expect, test, type Page, type Route } from '@playwright/test'

const token = 'AbCdEfGhIjKlMnOpQrStUvWxYz0123456789-_AbCdE'
const expiresAt = '2026-12-19T15:00:00Z'
const family = { id: 'family', name: 'Silva' }
const noFamily = { status: 404, json: { error: 'Sem família.', code: 'FAMILY_NOT_FOUND' } }

type Options = {
  signedIn?: boolean
  hasFamily?: boolean
  lookup?: (route: Route) => Promise<void>
  accept?: (route: Route) => Promise<void>
}

async function setup(page: Page, options: Options = {}) {
  const state = { signedIn: options.signedIn ?? true, hasFamily: options.hasFamily ?? false, lookups: 0, accepts: 0 }
  await page.setViewportSize({ width: 360, height: 740 })
  await page.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (r) => state.signedIn
    ? r.fulfill({ json: { id: 'guest', email: 'guest@example.com' } })
    : r.fulfill({ status: 403, body: '' }))
  await page.route('**/families/me', (r) => state.hasFamily ? r.fulfill({ json: family }) : r.fulfill(noFamily))
  await page.route('**/families/me/members', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/users', (r) => r.fulfill({ json: [{ email: 'owner@example.com' }, { email: 'guest@example.com' }] }))
  await page.route('**/families/me/invitations/active', (r) => r.fulfill({ json: { invitation: null } }))
  await page.route('**/families/invitations/lookup', (r) => {
    state.lookups++
    return options.lookup ? options.lookup(r) : r.fulfill({ json: { familyName: 'Silva', expiresAt } })
  })
  await page.route('**/families/invitations/accept', (r) => {
    state.accepts++
    expect(r.request().postDataJSON()).toEqual({ token })
    if (options.accept) return options.accept(r)
    state.hasFamily = true
    return r.fulfill({ json: family })
  })
  return state
}

const pending = (page: Page) => page.evaluate(() => sessionStorage.getItem('oraculum.pendingInvite'))

async function expectNoHorizontalScroll(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
}

test.describe('US2 — accept an invitation', () => {
  test('the pending invitation survives the Google sign-in and joins the family', async ({ page }) => {
    const state = await setup(page, { signedIn: false })
    await page.route('**/auth/federated/google/start', (r) => {
      state.signedIn = true
      return r.fulfill({ status: 302, headers: { Location: '/?federatedSuccess=true' } })
    })
    await page.goto(`/#invite=${token}`)
    await expect(page.getByRole('heading', { name: 'Join Silva' })).toBeVisible()
    await expect(page.getByText(/Valid until Dec 19, 2026/)).toBeVisible()
    expect(page.url()).not.toContain(token)
    expect(new URL(page.url()).hash).toBe('#invite')
    expect(await pending(page)).toBe(token)
    await expect(page.getByRole('button', { name: 'Join family' })).toHaveCount(0)
    await expectNoHorizontalScroll(page)

    await page.getByRole('button', { name: 'Sign in with Google' }).click()
    await expect(page).toHaveURL(/federatedSuccess=true/)
    await expect(page.getByText('Signed in as guest@example.com')).toBeVisible()
    await page.getByRole('button', { name: 'Join family' }).click()

    await expect(page.getByText('You joined Silva.')).toBeVisible()
    await expect(page.locator('.access-list')).toContainText('guest@example.com')
    expect(await pending(page)).toBeNull()
    expect(page.url()).not.toContain('invite')
    expect(state.accepts).toBe(1)
    await page.reload()
    await expect(page.getByRole('heading', { name: 'People with access' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Join Silva' })).toHaveCount(0)
  })

  test('"Not now" leaves without joining and forgets the invitation', async ({ page }) => {
    const state = await setup(page)
    await page.goto(`/#invite=${token}`)
    await page.getByRole('button', { name: 'Not now' }).click()
    await expect(page.getByRole('button', { name: 'Create family' })).toBeVisible()
    expect(await pending(page)).toBeNull()
    expect(state.accepts).toBe(0)
    const lookups = state.lookups
    await page.reload()
    await expect(page.getByRole('button', { name: 'Create family' })).toBeVisible()
    expect(state.lookups).toBe(lookups)
  })

  test('an invalid invitation says so without naming a family', async ({ page }) => {
    const state = await setup(page, {
      lookup: (r) => r.fulfill({ status: 404, json: { error: 'Convite inválido.', code: 'INVITATION_INVALID' } }),
    })
    await page.goto(`/#invite=${token}`)
    await expect(page.getByText('This invitation is no longer valid. Ask for a new link.')).toBeVisible()
    await expect(page.getByText('Silva')).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Join family' })).toHaveCount(0)
    await page.getByRole('button', { name: 'Continue' }).click()
    await expect(page.getByRole('button', { name: 'Create family' })).toBeVisible()
    expect(state.accepts).toBe(0)
  })

  test('someone who already has a family cannot join', async ({ page }) => {
    const state = await setup(page, { hasFamily: true })
    await page.goto(`/#invite=${token}`)
    await expect(page.getByText('You already belong to a family, so you cannot join another one.')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Join family' })).toHaveCount(0)
    await page.getByRole('button', { name: 'Continue' }).click()
    await expect(page.getByRole('heading', { name: 'People with access' })).toBeVisible()
    expect(state.accepts).toBe(0)
  })

  test('a family that filled up refuses the entry', async ({ page }) => {
    const state = await setup(page, {
      accept: (r) => r.fulfill({ status: 409, json: { error: 'Cheia.', code: 'FAMILY_FULL' } }),
    })
    await page.goto(`/#invite=${token}`)
    await page.getByRole('button', { name: 'Join family' }).click()
    await expect(page.getByText('This family already has 2 people with access, the maximum.')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Join family' })).toHaveCount(0)
    expect(state.accepts).toBe(1)
  })

  test('a lost response is resolved by checking the family, without joining twice', async ({ page }) => {
    const state = await setup(page, {
      accept: async (r) => {
        state.hasFamily = true
        await r.abort()
      },
    })
    await page.goto(`/#invite=${token}`)
    await page.getByRole('button', { name: 'Join family' }).click()
    await expect(page.getByText('You joined Silva.')).toBeVisible()
    expect(state.accepts).toBe(1)
  })

  test('a lost response that did not join lets the person try again', async ({ page }) => {
    let fail = true
    const state = await setup(page, {
      accept: async (r) => {
        if (fail) {
          fail = false
          return r.abort()
        }
        state.hasFamily = true
        return r.fulfill({ json: family })
      },
    })
    await page.goto(`/#invite=${token}`)
    await page.getByRole('button', { name: 'Join family' }).click()
    await expect(page.getByText('Could not confirm whether you joined. Check your connection and try again.')).toBeVisible()
    await page.getByRole('button', { name: 'Join family' }).click()
    await expect(page.getByText('You joined Silva.')).toBeVisible()
    expect(state.accepts).toBe(2)
  })

  test('a failed sign-in suggests opening the link in the browser', async ({ page }) => {
    await setup(page, { signedIn: false })
    await page.goto(`/?federatedError=${encodeURIComponent('Google sign-in failed.')}#invite=${token}`)
    await expect(page.getByText('Google sign-in failed.')).toBeVisible()
    await expect(page.getByText(/open the invitation link in your phone.s browser/)).toBeVisible()
    await expect(page.getByRole('button', { name: 'Sign in with Google' })).toBeVisible()
  })
})
