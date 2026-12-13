import { test, expect, type Page } from '@playwright/test'

async function mockSession(page: Page, authenticated: boolean) {
  await page.route('**/actuator/health', (route) =>
    route.fulfill({ json: { status: 'UP' } }))
  await page.route('**/families/me/products', (route) => route.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list/suggestions', (route) => route.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list', (route) => route.fulfill({ json: [] }))
  await page.route('**/auth/me', (route) =>
    authenticated
      ? route.fulfill({ json: { id: 'user-1', email: 'person@example.com' } })
      : route.fulfill({ status: 401 }))
}

test('shows Google login option with local login', async ({ page }) => {
  await page.goto('/')

  await expect(page.getByRole('button', { name: 'Sign in with Google' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible()
})

test('presents public authentication without application navigation', async ({ page }) => {
  await mockSession(page, false)
  await page.goto('/')

  await expect(page.getByRole('main')).toHaveAttribute('data-layout', 'public')
  await expect(page.getByRole('navigation', { name: 'Family navigation' })).toHaveCount(0)
  await expect(page.getByLabel('Email')).toBeVisible()
  await expect(page.getByLabel('Password')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Register' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Sign in with Google' })).toBeVisible()
  const controls = page.locator('main button, main input')
  const covered = await controls.evaluateAll((elements) => elements.filter((element) =>
    element.matches('button.button') || Boolean(element.closest('.field'))).length)
  expect(covered / await controls.count()).toBeGreaterThanOrEqual(0.9)
})

test('public form is usable by keyboard on mobile and announces login errors', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await mockSession(page, false)
  await page.route('**/auth/login', (route) =>
    route.fulfill({ status: 401, json: { error: 'Invalid credentials.' } }))
  await page.goto('/')
  await expect(page.getByLabel('Email')).toBeVisible()

  await page.keyboard.press('Tab')
  await expect(page.getByLabel('Email')).toBeFocused()
  expect(await page.getByLabel('Email').evaluate((element) => getComputedStyle(element).outlineStyle)).not.toBe('none')
  await page.keyboard.type('person@example.com')
  await page.keyboard.press('Tab')
  await page.keyboard.type('invalid')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('alert')).toHaveText('Invalid credentials.')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
})

test('presents the reference shell while keeping future destinations unavailable', async ({ page }) => {
  await page.setViewportSize({ width: 1152, height: 648 })
  const requests: { url: string; method: string }[] = []
  page.on('request', (request) => requests.push({ url: request.url(), method: request.method() }))
  await mockSession(page, true)
  await page.route('**/families/me', (route) =>
    route.fulfill({ json: { id: 'family-1', name: 'Family Silva' } }))
  await page.route('**/families/me/members', (route) =>
    route.fulfill({ json: [] }))
  await page.goto('/')

  await expect(page.getByRole('main')).toHaveAttribute('data-layout', 'application')
  const navigation = page.getByRole('navigation', { name: 'Main navigation' })
  await expect(navigation.getByRole('link')).toHaveCount(6)
  const familyLink = navigation.getByRole('link', { name: 'Family', exact: true })
  await expect(familyLink).toBeVisible()
  await expect(familyLink).toHaveAttribute('aria-current', 'page')
  await expect(navigation.getByRole('link', { name: 'Family members' })).toHaveCount(0)
  const shoppingLink = navigation.getByRole('link', { name: 'Shopping', exact: true })
  await expect(shoppingLink).toHaveAttribute('href', '#shopping-list')
  await expect(navigation.getByRole('link', { name: 'Pantry', exact: true })).toHaveAttribute('href', '#pantry')
  await expect(navigation.getByRole('link', { name: 'Markets', exact: true })).toHaveAttribute('href', '#markets')
  await expect(navigation.getByRole('link', { name: 'Insights', exact: true })).toHaveAttribute('href', '#insights')
  await expect(navigation.getByRole('link', { name: 'Recipes', exact: true })).toHaveAttribute('href', '#recipes')
  for (const label of ['Dashboard', 'Calendar']) {
    const unavailableItem = navigation.getByText(label, { exact: true })
    await expect(unavailableItem).toHaveAttribute('aria-disabled', 'true')
    expect(await unavailableItem.evaluate((element) => element.tabIndex)).toBe(-1)
    await expect(navigation.getByRole('link', { name: label, exact: true })).toHaveCount(0)
  }
  await expect(page.getByText('Settings', { exact: true })).toHaveAttribute('aria-disabled', 'true')
  await expect(page.getByText('person@example.com')).toBeVisible()
  await expect(page.getByText('No family members yet.')).toBeVisible()
  await expect(page.locator('#products, #shopping-list')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Add member' })).toBeVisible()
  await expect(page.getByRole('search')).toBeVisible()
  await expect(page.getByRole('searchbox', { name: 'Search unavailable' })).toBeDisabled()
  await expect(page.getByRole('button', { name: 'Notifications unavailable' })).toBeDisabled()
  const requestsBeforeNavigation = requests.length
  const initialRequests = requests.slice(0, requestsBeforeNavigation)
  expect(initialRequests.some((request) => {
    const path = new URL(request.url).pathname
    return path.endsWith('/families/me/products') || path.endsWith('/families/me/shopping-list')
  })).toBe(false)
  await shoppingLink.click()
  await expect(shoppingLink).toHaveAttribute('aria-current', 'page')
  await expect(page.getByRole('heading', { name: 'Shopping', level: 1 })).toBeVisible()
  await expect(page.locator('#family, #members')).toHaveCount(0)
  await expect(page.locator('#products')).toBeVisible()
  await expect(page.locator('#shopping-list')).toBeVisible()
  const shoppingRequests = requests.slice(requestsBeforeNavigation)
  expect(shoppingRequests.filter((request) => request.method !== 'GET')).toEqual([])
  expect(shoppingRequests.map((request) => new URL(request.url).pathname)).toEqual(expect.arrayContaining([
    '/families/me/products',
    '/families/me/shopping-list',
  ]))
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  const controls = page.locator('.application-layout button, .application-layout input')
  const covered = await controls.evaluateAll((elements) => elements.filter((element) =>
    element.matches('button.button') || Boolean(element.closest('.field, .binary-control, .topbar-search'))).length)
  expect(covered / await controls.count()).toBeGreaterThanOrEqual(0.9)
  await familyLink.click()
  await expect(page.locator('#family')).toBeVisible()
  await expect(page.locator('#products, #shopping-list')).toHaveCount(0)
})

test('mobile bottom navigation works with the keyboard without horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await mockSession(page, true)
  await page.route('**/families/me', (route) =>
    route.fulfill({ json: { id: 'family-1', name: 'A very long family name that remains readable on a small screen' } }))
  await page.route('**/families/me/members', (route) =>
    route.fulfill({ json: [{ id: 'member-1', name: 'A very long member name that remains readable on a small screen', responsible: false, primary: false }] }))
  await page.goto('/')

  await expect(page.getByRole('button', { name: 'Navigation menu' })).toBeHidden()
  const familyLink = page.getByRole('link', { name: 'Family', exact: true })
  const shoppingLink = page.getByRole('link', { name: 'Shopping', exact: true })
  await expect(familyLink).toBeVisible()
  await expect(familyLink).toHaveAttribute('aria-current', 'page')
  await expect(page.getByRole('link', { name: 'Family members' })).toHaveCount(0)
  await shoppingLink.focus()
  await expect(shoppingLink).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(shoppingLink).toHaveAttribute('aria-current', 'page')
  await familyLink.focus()
  await page.keyboard.press('Enter')
  await expect(familyLink).toHaveAttribute('aria-current', 'page')
  await expect(page.locator('#members')).toBeVisible()
  await expect(page.getByRole('button', { name: /Remove A very long member/ })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
})

test('reports member loading errors instead of showing an empty state', async ({ page }) => {
  await mockSession(page, true)
  await page.route('**/families/me', (route) =>
    route.fulfill({ json: { id: 'family-1', name: 'Family Silva' } }))
  await page.route('**/families/me/members', (route) =>
    route.request().method() === 'POST'
      ? route.fulfill({ json: { id: 'member-1', name: 'Ana', responsible: false, primary: false } })
      : route.fulfill({ status: 503, json: { error: 'Members temporarily unavailable.' } }))
  await page.goto('/')

  await expect(page.locator('#members').getByText('Members temporarily unavailable.', { exact: true })).toBeVisible()
  await expect(page.getByText('No family members yet.')).toHaveCount(0)
  await page.getByLabel('Member name').fill('Ana')
  await page.getByRole('button', { name: 'Add member' }).click()
  await expect(page.getByText('Member created.')).toBeVisible()
  await expect(page.locator('#members').getByText('Members temporarily unavailable.', { exact: true })).toBeVisible()
})

test('keeps desktop navigation available while scrolling a long member list', async ({ page }) => {
  await page.setViewportSize({ width: 1152, height: 648 })
  await mockSession(page, true)
  await page.route('**/families/me', (route) =>
    route.fulfill({ json: { id: 'family-1', name: 'Family Silva' } }))
  await page.route('**/families/me/members', (route) =>
    route.fulfill({ json: Array.from({ length: 25 }, (_, index) => ({
      id: `member-${index}`, name: `Member ${index}`, responsible: false, primary: false,
    })) }))
  await page.goto('/')
  const navigation = page.getByRole('navigation', { name: 'Main navigation' })
  await expect(page.getByText('Member 24', { exact: true })).toBeVisible()
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  const position = await navigation.boundingBox()
  expect(position?.y).toBeGreaterThanOrEqual(0)
  expect(position?.y).toBeLessThan(720)
})
