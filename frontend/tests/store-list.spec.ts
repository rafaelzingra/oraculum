import { expect, test } from '@playwright/test'

test('shows identical names told apart without IDs and distinguishes empty from failure', async ({ page }) => {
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
  await page.getByRole('link', { name: 'Settings', exact: true }).click()
  await page.getByRole('tab', { name: 'Markets' }).click()
  await expect(page.getByRole('heading', { name: 'Markets', level: 2 })).toBeInViewport()
  await expect(page.getByRole('listitem').filter({ hasText: 'Market' })).toHaveCount(2)
  await expect(page.getByText('Market (1 of 2)', { exact: true })).toBeVisible()
  await expect(page.getByText('Market (2 of 2)', { exact: true })).toBeVisible()
  await expect(page.getByText('a4044342-d9f1-4291-b839-5aa9a476d103')).toHaveCount(0)
  mode = 1
  await page.reload()
  await expect(page.getByText('No stores yet.')).toBeVisible()
  mode = 2
  await page.reload()
  await expect(page.getByText('Could not load stores.')).toBeVisible()
  await expect(page.getByText('No stores yet.')).toHaveCount(0)
})
