import { test, expect, type Page } from '@playwright/test'

async function mockSession(page: Page, authenticated: boolean) {
  await page.route('**/actuator/health', (route) =>
    route.fulfill({ json: { status: 'UP' } }))
  await page.route('**/families/me/products', (route) => route.fulfill({ json: [] }))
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

test('presents family and members in the application layout without future modules', async ({ page }) => {
  await mockSession(page, true)
  await page.route('**/families/me', (route) =>
    route.fulfill({ json: { id: 'family-1', name: 'Family Silva' } }))
  await page.route('**/families/me/members', (route) =>
    route.fulfill({ json: [] }))
  await page.goto('/')

  await expect(page.getByRole('main')).toHaveAttribute('data-layout', 'application')
  const navigation = page.getByRole('navigation', { name: 'Family navigation' })
  await expect(navigation.getByRole('link')).toHaveCount(2)
  await expect(navigation.getByRole('link', { name: 'Family', exact: true })).toBeVisible()
  await expect(navigation.getByRole('link', { name: 'Family members' })).toBeVisible()
  await expect(page.getByText('person@example.com')).toBeVisible()
  await expect(page.getByText('No family members yet.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Add member' })).toBeVisible()
  await expect(page.getByRole('search')).toHaveCount(0)
  const controls = page.locator('.application-layout button, .application-layout input')
  const covered = await controls.evaluateAll((elements) => elements.filter((element) =>
    element.matches('button.button') || Boolean(element.closest('.field, .binary-control'))).length)
  expect(covered / await controls.count()).toBeGreaterThanOrEqual(0.9)
})

test('mobile navigation opens and closes with the keyboard without horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await mockSession(page, true)
  await page.route('**/families/me', (route) =>
    route.fulfill({ json: { id: 'family-1', name: 'A very long family name that remains readable on a small screen' } }))
  await page.route('**/families/me/members', (route) =>
    route.fulfill({ json: [{ id: 'member-1', name: 'A very long member name that remains readable on a small screen', responsible: false, primary: false }] }))
  await page.goto('/')

  const menu = page.getByRole('button', { name: 'Navigation menu' })
  await expect(menu).toBeVisible()
  await menu.focus()
  await page.keyboard.press('Enter')
  await expect(menu).toHaveAttribute('aria-expanded', 'true')
  await expect(page.getByRole('link', { name: 'Family members' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(menu).toHaveAttribute('aria-expanded', 'false')
  await expect(page.getByRole('link', { name: 'Family members' })).toBeHidden()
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
  await page.setViewportSize({ width: 1280, height: 720 })
  await mockSession(page, true)
  await page.route('**/families/me', (route) =>
    route.fulfill({ json: { id: 'family-1', name: 'Family Silva' } }))
  await page.route('**/families/me/members', (route) =>
    route.fulfill({ json: Array.from({ length: 25 }, (_, index) => ({
      id: `member-${index}`, name: `Member ${index}`, responsible: false, primary: false,
    })) }))
  await page.goto('/')
  const navigation = page.getByRole('navigation', { name: 'Family navigation' })
  await expect(page.getByText('Member 24', { exact: true })).toBeVisible()
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  const position = await navigation.boundingBox()
  expect(position?.y).toBeGreaterThanOrEqual(0)
  expect(position?.y).toBeLessThan(720)
})
