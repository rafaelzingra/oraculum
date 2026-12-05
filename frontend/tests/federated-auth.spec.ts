import { test, expect } from '@playwright/test'

test('shows Google login option with local login', async ({ page }) => {
  await page.goto('/')

  await expect(page.getByRole('button', { name: 'Sign in with Google' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible()
})
