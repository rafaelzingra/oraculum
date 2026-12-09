import { expect, test } from '@playwright/test'

test('shows identical names with distinct IDs and distinguishes empty from failure', async ({ page }) => {
  await page.route('**/actuator/health', (route) => route.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (route) => route.fulfill({ json: { id: 'user', email: 'person@example.com' } }))
  await page.route('**/families/me', (route) => route.fulfill({ json: { id: 'family', name: 'Family' } }))
  await page.route('**/families/me/members', (route) => route.fulfill({ json: [] }))
  let mode = 0
  await page.route('**/families/me/stores', (route) => route.fulfill(mode === 0 ? { json: [
    { id: 'a4044342-d9f1-4291-b839-5aa9a476d103', name: 'Market' },
    { id: 'b4044342-d9f1-4291-b839-5aa9a476d103', name: 'Market' },
  ] } : mode === 1 ? { json: [] } : { status: 500 }))
  await page.goto('/')
  await page.getByRole('link', { name: 'Markets', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Markets', level: 1 })).toBeInViewport()
  await expect(page.getByRole('listitem').filter({ hasText: 'Market' })).toHaveCount(2)
  await expect(page.getByText('a4044342-d9f1-4291-b839-5aa9a476d103')).toBeVisible()
  await expect(page.getByText('b4044342-d9f1-4291-b839-5aa9a476d103')).toBeVisible()
  mode = 1
  await page.reload()
  await expect(page.getByText('No stores yet.')).toBeVisible()
  mode = 2
  await page.reload()
  await expect(page.getByText('Could not load stores.')).toBeVisible()
  await expect(page.getByText('No stores yet.')).toHaveCount(0)
})

test('navigates to Markets at the top on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.route('**/actuator/health', (route) => route.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (route) => route.fulfill({ json: { id: 'user', email: 'person@example.com' } }))
  await page.route('**/families/me', (route) => route.fulfill({ json: { id: 'family', name: 'Family' } }))
  await page.route('**/families/me/members', (route) => route.fulfill({ json: [] }))
  await page.route('**/families/me/stores', (route) => route.fulfill({ json: [] }))
  await page.goto('/')
  await page.getByRole('button', { name: 'Navigation menu' }).click()
  await page.getByRole('link', { name: 'Markets', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Markets', level: 1 })).toBeInViewport()
  expect(await page.evaluate(() => window.scrollY)).toBe(0)
  await page.getByRole('button', { name: 'Navigation menu' }).click()
  await page.getByRole('link', { name: 'Family', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Markets', level: 1 })).toHaveCount(0)
})
