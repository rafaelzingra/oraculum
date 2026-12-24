import { expect, test } from '@playwright/test'

test('edits, cancels and validates the current family name', async ({ page }) => {
  let name = 'Original'
  let patches = 0
  await page.route('**/actuator/health', (route) => route.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (route) => route.fulfill({ json: { id: 'user-1', email: 'person@example.com' } }))
  await page.route('**/families/me/members', (route) => route.fulfill({ json: [] }))
  await page.route('**/families/me', async (route) => {
    if (route.request().method() === 'PATCH') {
      patches += 1
      name = route.request().postDataJSON().name.trim()
    }
    await route.fulfill({ json: { id: 'family-1', name } })
  })
  await page.goto('/#family')
  await page.getByRole('button', { name: 'Edit family' }).click()
  await page.getByLabel('Edit family name').fill('Ignored')
  await page.getByRole('button', { name: 'Cancel family edit' }).click()
  expect(patches).toBe(0)
  await page.getByRole('button', { name: 'Edit family' }).click()
  await page.getByLabel('Edit family name').fill(' Updated ')
  await page.getByRole('button', { name: 'Save family' }).click()
  await expect(page.getByRole('heading', { name: 'Updated', level: 2 })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Updated', level: 2 })).toBeVisible()
  await page.getByRole('button', { name: 'Edit family' }).click()
  await page.getByLabel('Edit family name').fill(' ')
  await page.getByRole('button', { name: 'Save family' }).click()
  await expect(page.getByText(/name.*2.*50/i)).toBeVisible()
  expect(patches).toBe(1)
})
