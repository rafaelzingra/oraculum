import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.route('**/actuator/health', (route) => route.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (route) => route.fulfill({ json: { id: 'user-1', email: 'person@example.com' } }))
  await page.route('**/families/me/products', (route) => route.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list/suggestions', (route) => route.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list', (route) => route.fulfill({ json: [] }))
})

test('an unrecognized 404 during family lookup is not presented as an absent family', async ({ page }) => {
  await page.route('**/families/me', (route) => route.fulfill({ status: 404 }))
  await page.goto('/')
  await expect(page.getByText('The family request failed.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Create family' })).not.toBeVisible()
})

test('a lost family creation response refreshes current state without claiming success or retrying', async ({ page }) => {
  let created = false
  let attempts = 0
  await page.route('**/families/me', (route) => created
    ? route.fulfill({ json: { id: 'family-1', name: 'Family Silva' } })
    : route.fulfill({ status: 404, json: { error: 'Family not found.', code: 'FAMILY_NOT_FOUND' } }))
  await page.route('**/families/me/members', (route) => route.fulfill({ json: [] }))
  await page.route('**/families', async (route) => {
    attempts += 1
    created = true
    await route.abort()
  })

  await page.goto('/')
  await page.getByLabel('Family name').fill('Family Silva')
  await page.getByRole('button', { name: 'Create family' }).click()

  await expect(page.getByText('Family Silva', { exact: true })).toBeVisible()
  await expect(page.getByText(/outcome unknown/i)).toBeVisible()
  await expect(page.getByText('Family created.')).not.toBeVisible()
  expect(attempts).toBe(1)
})

test('confirmed rejection is not reported as an unknown outcome', async ({ page }) => {
  await page.route('**/families/me', (route) => route.fulfill({ status: 404, json: { code: 'FAMILY_NOT_FOUND' } }))
  await page.route('**/families', (route) => route.fulfill({
    status: 400,
    json: { error: 'Invalid family name.', code: 'MUTATION_REJECTED' },
  }))

  await page.goto('/')
  await page.getByLabel('Family name').fill('X')
  await page.getByRole('button', { name: 'Create family' }).click()
  await expect(page.getByText('Invalid family name.')).toBeVisible()
  await expect(page.getByText(/outcome unknown/i)).not.toBeVisible()
})

test('confirmed member creation displays success', async ({ page }) => {
  await page.route('**/families/me', (route) => route.fulfill({ json: { id: 'family-1', name: 'Family' } }))
  await page.route('**/families/me/members', (route) => route.request().method() === 'GET'
    ? route.fulfill({ json: [] })
    : route.fulfill({ json: { id: 'member-1', name: 'Member', responsible: false, primary: false } }))
  await page.goto('/')
  await page.getByLabel('Member name').fill('Member')
  await page.getByRole('button', { name: 'Add member' }).click()
  await expect(page.getByText('Member created.')).toBeVisible()
  await expect(page.getByText('Member', { exact: true })).toBeVisible()
})

test('an unrelated member in a successful update response is not a confirmation', async ({ page }) => {
  await page.route('**/families/me', (route) => route.fulfill({ json: { id: 'family-1', name: 'Family' } }))
  await page.route('**/families/me/members', (route) => route.fulfill({
    json: [{ id: 'member-1', name: 'Existing', responsible: false, primary: false }],
  }))
  await page.route('**/families/me/members/member-1', (route) => route.fulfill({
    json: { id: 'member-2', name: 'Other', responsible: true, primary: false },
  }))
  await page.goto('/')
  await page.getByRole('checkbox', { name: 'Existing responsible' }).click()
  await expect(page.getByText(/outcome unknown/i)).toBeVisible()
  await expect(page.getByText('Responsibility updated.')).not.toBeVisible()
})

test('a lost response followed by expired authentication requests sign-in without claiming failure', async ({ page }) => {
  let queries = 0
  await page.route('**/families/me', (route) => route.fulfill({ json: { id: 'family-1', name: 'Family' } }))
  await page.route('**/families/me/members', async (route) => {
    if (route.request().method() === 'POST') return route.abort()
    queries += 1
    return queries === 1 ? route.fulfill({ json: [] }) : route.fulfill({ status: 403 })
  })
  await page.goto('/')
  await page.getByLabel('Member name').fill('Member')
  await page.getByRole('button', { name: 'Add member' }).click()
  await expect(page.getByText(/outcome unknown/i)).toBeVisible()
  await expect(page.locator('#members').getByText('Current state is unknown. Please sign in again.', { exact: true })).toBeVisible()
  await expect(page.getByText('Member created.')).not.toBeVisible()
})

for (const failure of ['unexpected', 'incomplete', 'expired'] as const) {
  test(`member mutation ${failure} response stays unknown when refresh fails`, async ({ page }) => {
    let queries = 0
    let mutations = 0
    await page.route('**/families/me', (route) => route.fulfill({ json: { id: 'family-1', name: 'Family' } }))
    await page.route('**/families/me/members', async (route) => {
      if (route.request().method() === 'GET') {
        queries += 1
        if (queries === 1) {
          await route.fulfill({ json: [{ id: 'member-1', name: 'Existing', responsible: false, primary: false }] })
        } else {
          await route.abort()
        }
        return
      }
      mutations += 1
      if (failure === 'unexpected') await route.fulfill({ status: 500 })
      if (failure === 'incomplete') await route.fulfill({ json: { id: 'member-2' } })
      if (failure === 'expired') await route.fulfill({ status: 403 })
    })

    await page.goto('/')
    await expect(page.getByText('Existing', { exact: true })).toBeVisible()
    await page.getByLabel('Member name').fill('Another')
    await page.getByRole('button', { name: 'Add member' }).click()
    await expect(page.getByText(/outcome unknown/i)).toBeVisible()
    await expect(page.getByText(/current state.*unknown/i)).toBeVisible()
    await expect(page.getByText('Member created.')).not.toBeVisible()
    await expect(page.getByText('No family members yet.')).not.toBeVisible()
    expect(mutations).toBe(1)
    if (failure === 'expired') {
      await expect(page.locator('#members').getByText('Outcome unknown. Please sign in again.', { exact: true })).toBeVisible()
    }
  })
}

for (const operation of ['responsibility', 'remove'] as const) {
  test(`lost ${operation} response refreshes members without retrying or claiming success`, async ({ page }) => {
    let updated = false
    let attempts = 0
    await page.route('**/families/me', (route) => route.fulfill({ json: { id: 'family-1', name: 'Family' } }))
    await page.route('**/families/me/members', (route) => route.fulfill({
      json: updated && operation === 'remove' ? [] : [{
        id: 'member-1', name: 'Existing', responsible: updated && operation === 'responsibility', primary: false,
      }],
    }))
    await page.route('**/families/me/members/member-1', async (route) => {
      attempts += 1
      updated = true
      await route.abort()
    })
    await page.goto('/')
    const responsible = page.getByRole('checkbox', { name: 'Existing responsible' })
    await expect(responsible).toBeVisible()
    if (operation === 'responsibility') await responsible.click()
    else await page.getByRole('button', { name: 'Remove Existing' }).click()
    await expect(page.getByText(/outcome unknown/i)).toBeVisible()
    if (operation === 'responsibility') await expect(responsible).toBeChecked()
    else await expect(page.getByText('No family members yet.')).toBeVisible()
    await expect(page.getByText(operation === 'remove' ? 'Member removed.' : 'Responsibility updated.')).not.toBeVisible()
    expect(attempts).toBe(1)
  })
}
