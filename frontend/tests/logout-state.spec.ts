import { expect, test } from '@playwright/test'

// Feature 051: sair descarta o estado em memória; a próxima pessoa não vê dados da anterior (mocks).
test('signing out and in as another person shows none of the previous data', async ({ page }) => {
  let current: 'first' | 'second' | null = 'first'
  await page.setViewportSize({ width: 360, height: 800 })
  await page.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (r) => current
    ? r.fulfill({ json: { id: current, email: current === 'first' ? 'first@example.com' : 'second@example.com', language: 'en' } })
    : r.fulfill({ status: 401, json: {} }))
  await page.route('**/auth/logout', (r) => { current = null; return r.fulfill({ status: 204 }) })
  await page.route('**/auth/login', (r) => { current = 'second'; return r.fulfill({ status: 200 }) })
  await page.route('**/families/me', (r) => current === 'first'
    ? r.fulfill({ json: { id: 'family-1', name: 'Alpha Family' } })
    : r.fulfill({ status: 404, json: {} }))
  await page.route('**/families/me/members', (r) => r.fulfill({
    json: current === 'first'
      ? [{ id: 'm1', name: 'Alice Previous', responsible: true, primary: false, birthDate: null, gender: 'UNSPECIFIED' }]
      : [],
  }))
  await page.goto('/#settings/family')
  await expect(page.getByText('Alpha Family').first()).toBeVisible()
  await expect(page.getByText('Alice Previous').first()).toBeVisible()

  await page.locator('.profile-menu summary').click()
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page.locator('[data-layout="public"]')).toBeVisible()

  await page.getByLabel('Email').fill('second@example.com')
  await page.getByLabel('Password').fill('Valid123!')
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page.locator('[data-layout="application"]')).toBeVisible()

  // Volta à tela da família sem recarregar: um reload esconderia estado que ficou na memória.
  await page.evaluate(() => { window.location.hash = '#settings/family' })
  await expect(page.locator('main.application-content h1').first()).toBeVisible()
  const body = page.locator('body')
  await expect(body).toContainText('second@example.com')
  await expect(body).not.toContainText('Alpha Family')
  await expect(body).not.toContainText('Alice Previous')
  await expect(body).not.toContainText('first@example.com')
  await expect(page.locator('input[value="Alpha Family"], input[value="Alice Previous"]')).toHaveCount(0)
})
