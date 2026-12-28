import { expect, test, type Page } from '@playwright/test'

const id = 'c4044342-d9f1-4291-b839-5aa9a476d103'

async function setup(page: Page) {
  await page.route('**/actuator/health', (route) => route.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (route) => route.fulfill({ json: { id: 'user-1', email: 'person@example.com' } }))
  await page.route('**/families/me', (route) => route.fulfill({ json: { id: 'family-1', name: 'Family' } }))
  await page.route('**/families/me/members', (route) => route.fulfill({ json: [] }))
}

test('creates normalized stores, shows the new store without its ID and cancels without sending', async ({ page }) => {
  await setup(page)
  let submissions = 0
  await page.route('**/families/me/stores', (route) => {
    if (route.request().method() === 'GET') return route.fulfill({ json: [] })
    submissions++
    expect(route.request().postDataJSON()).toEqual({ name: 'Green  Tea' })
    return route.fulfill({ status: 201, json: { id, name: 'Green  Tea' } })
  })
  await page.goto('/')
  await page.getByRole('link', { name: 'Settings', exact: true }).click()
  await page.getByRole('tab', { name: 'Markets' }).click()
  await page.getByRole('button', { name: 'Add store' }).click()
  const dialog = page.getByRole('dialog', { name: 'Add store' })
  await dialog.getByLabel('Store name').fill('\u0085Green  Tea\ufeff')
  await dialog.getByRole('button', { name: 'Add store' }).click()
  await expect(dialog).toHaveCount(0)
  await expect(page.getByText('Store created.')).toBeVisible()
  await expect(page.getByText('Green  Tea', { exact: true })).toBeVisible()
  await expect(page.getByText(id)).toHaveCount(0)
  await page.getByRole('button', { name: 'Add store' }).click()
  await page.getByLabel('Store name').fill('Cancelled')
  await page.getByRole('button', { name: 'Cancel', exact: true }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.getByRole('button', { name: 'Add store' }).click()
  await expect(page.getByLabel('Store name')).toHaveValue('')
  expect(submissions).toBe(1)
})
