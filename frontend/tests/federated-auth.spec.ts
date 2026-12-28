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

// Feature 083: título novo, Google primeiro e principal, e-mail e senha embaixo.
test('the entry screen leads with Google and keeps e-mail and password below', async ({ page }) => {
  await page.goto('/')

  await expect(page.getByRole('heading', { level: 1, name: 'Sign in to Oraculum' })).toBeVisible()
  const google = page.getByRole('button', { name: 'Sign in with Google' })
  await expect(google).toHaveClass(/button--primary/)
  await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toHaveClass(/button--secondary/)
  const [googleBox, emailBox] = [await google.boundingBox(), await page.getByLabel('Email').boundingBox()]
  expect(googleBox!.y).toBeLessThan(emailBox!.y)
  expect(await page.locator('.auth-panel').getByRole('button').first().innerText()).toBe('Sign in with Google')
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
  await page.goto('/#family')

  await expect(page.getByRole('main')).toHaveAttribute('data-layout', 'application')
  const navigation = page.getByRole('navigation', { name: 'Main navigation' })
  await expect(navigation.getByRole('link')).toHaveCount(7)
  const familyLink = navigation.getByRole('link', { name: 'Settings', exact: true })
  await expect(familyLink).toBeVisible()
  await expect(familyLink).toHaveAttribute('aria-current', 'page')
  await expect(navigation.getByRole('link', { name: 'Family members' })).toHaveCount(0)
  const shoppingLink = navigation.getByRole('link', { name: 'Shopping', exact: true })
  await expect(shoppingLink).toHaveAttribute('href', '#shopping-list')
  await expect(navigation.getByRole('link', { name: 'Pantry', exact: true })).toHaveAttribute('href', '#pantry')
  await expect(navigation.getByRole('link', { name: 'Markets', exact: true })).toHaveCount(0)
  await expect(familyLink).toHaveAttribute('href', '#settings/family')
  await expect(navigation.getByRole('link', { name: 'Insights', exact: true })).toHaveAttribute('href', '#insights')
  await expect(navigation.getByRole('link', { name: 'Recipes', exact: true })).toHaveAttribute('href', '#recipes')
  await expect(navigation.getByRole('link', { name: 'Calendar', exact: true })).toHaveAttribute('href', '#calendar')
  await expect(navigation.getByRole('link', { name: 'Dashboard', exact: true })).toHaveAttribute('href', '#dashboard')
  await expect(page.getByRole('tab', { name: 'Markets' })).toBeVisible()
  await expect(page.locator('.profile-menu summary')).toHaveText('P')
  await expect(page.getByText('No family members yet.')).toBeVisible()
  await expect(page.locator('#products, #shopping-list')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Add member' })).toBeVisible()
  await expect(page.getByRole('search')).toHaveCount(0)
  await expect(page.getByRole('button', { name: /^Notifications, / })).toBeEnabled()
  const requestsBeforeNavigation = requests.length
  const initialRequests = requests.slice(0, requestsBeforeNavigation)
  expect(initialRequests.some((request) => {
    const path = new URL(request.url).pathname
    // A lista de compras é lida pelo sino (Feature 047); o Family em si não a carrega.
    return path.endsWith('/families/me/products')
  })).toBe(false)
  await shoppingLink.click()
  await expect(shoppingLink).toHaveAttribute('aria-current', 'page')
  await expect(page.getByRole('heading', { name: 'Shopping', level: 1 })).toBeVisible()
  await expect(page.locator('#family, #members')).toHaveCount(0)
  await expect(page.getByRole('navigation', { name: 'Shopping sections' }).getByRole('link')).toHaveCount(4)
  await page.getByRole('link', { name: 'Shopping list', exact: true }).click()
  await expect(page.locator('#shopping-list')).toBeVisible()
  await page.getByRole('link', { name: 'Back to Shopping' }).click()
  await page.getByRole('link', { name: 'Shopping list', exact: true }).click()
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
    element.matches('button.button') || Boolean(element.closest('.field, .binary-control, .language-switch, .theme-toggle'))).length)
  expect(covered / await controls.count()).toBeGreaterThanOrEqual(0.9)
  await familyLink.click()
  await expect(page.locator('#family')).toBeVisible()
  await expect(page.locator('#products, #shopping-list')).toHaveCount(0)
  await page.setViewportSize({ width: 360, height: 800 })
  const brand = (await page.locator('a.brand').filter({ visible: true }).first().boundingBox())!
  expect(brand.height).toBeGreaterThanOrEqual(44)
  expect(brand.width).toBeGreaterThanOrEqual(44)
})

test('shows the too-many-attempts message when login answers 429', async ({ page }) => {
  await page.route('**/auth/login', (route) =>
    route.fulfill({ status: 429, json: { error: 'Too many login attempts. Try again in 15 minutes.' } }))
  await page.goto('/')
  await page.getByLabel('Email').fill('person@example.com')
  await page.getByLabel('Password').fill('Wrong123!')
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()

  await expect(page.getByText('Too many login attempts. Try again in 15 minutes.')).toBeVisible()
})
