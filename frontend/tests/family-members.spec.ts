import { test, expect } from '@playwright/test'

test('creates, lists, updates responsibility and removes a family member', async ({ page }) => {
  const unique = Date.now()

  await page.goto('/')
  await page.getByLabel('Email').fill(`member-${unique}@example.com`)
  await page.getByLabel('Password').fill('Valid123!')
  await page.getByRole('button', { name: 'Register' }).click()
  await expect(page.getByText('Account created.')).toBeVisible()
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByText('Authenticated')).toBeVisible()

  await page.getByLabel('Family name').fill(`Family ${unique}`)
  await page.getByRole('button', { name: 'Create family' }).click()

  await page.getByLabel('Member name').fill('Ana Silva')
  await page.getByRole('button', { name: 'Add member' }).click()

  await expect(page.getByText('Ana Silva')).toBeVisible()
  await page.getByRole('checkbox', { name: 'Ana Silva responsible' }).click()
  await expect(page.getByRole('checkbox', { name: 'Ana Silva responsible' })).toBeChecked()

  await page.getByRole('button', { name: 'Remove Ana Silva' }).click()
  await expect(page.getByText('Ana Silva')).not.toBeVisible()
})
