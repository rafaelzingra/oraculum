import { test, expect } from '@playwright/test'

test('creates, lists, updates responsibility and removes a family member', async ({ page, request }) => {
  const response = await request.get('/actuator/health')
  expect(response.ok(), 'Backend and database must be available').toBe(true)
  expect((await response.json()).status).toBe('UP')
  const unique = Date.now()

  await page.goto('/')
  await page.getByLabel('Email').fill(`member-${unique}@example.com`)
  await page.getByLabel('Password').fill('Valid123!')
  await page.getByRole('button', { name: 'Register' }).click()
  await expect(page.getByText('Account created.')).toBeVisible()
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page.getByLabel('Family name')).toBeVisible()
  await expect(page.getByText('Authenticated')).toHaveCount(0)

  await page.getByLabel('Family name').fill(`Family ${unique}`)
  await page.getByRole('button', { name: 'Create family' }).click()

  await page.getByRole('button', { name: 'Add member' }).click()
  const dialog = page.getByRole('dialog', { name: 'Add member' })
  await dialog.getByLabel('Member name').fill('Ana Silva')
  await dialog.getByRole('button', { name: 'Add member' }).click()
  await expect(dialog).toHaveCount(0)

  await expect(page.getByText('Ana Silva')).toBeVisible()
  await page.getByRole('button', { name: /^Ana Silva/ }).click()
  await page.getByRole('checkbox', { name: 'Ana Silva responsible' }).click()
  await expect(page.getByRole('checkbox', { name: 'Ana Silva responsible' })).toBeChecked()

  await page.getByRole('button', { name: 'Remove Ana Silva' }).click()
  await page.getByRole('button', { name: 'Confirm removing Ana Silva' }).click()
  await expect(page.getByText('Ana Silva')).toHaveCount(0)
})

test('completes existing family and member actions with keyboard-accessible controls', async ({ page }) => {
  let familyExists = false
  await page.route('**/actuator/health', (route) => route.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (route) => route.fulfill({ json: { id: 'user-1', email: 'person@example.com' } }))
  await page.route('**/families/me', (route) => familyExists
    ? route.fulfill({ json: { id: 'family-1', name: 'Family Silva' } })
    : route.fulfill({ status: 404, json: { code: 'FAMILY_NOT_FOUND' } }))
  await page.route('**/families', async (route) => {
    expect(route.request().postDataJSON()).toEqual({ name: 'Family Silva' })
    familyExists = true
    await route.fulfill({ json: { id: 'family-1', name: 'Family Silva' } })
  })
  await page.route('**/families/me/members', async (route) => {
    if (route.request().method() === 'POST') {
      expect(route.request().postDataJSON()).toEqual({ name: 'Ana Silva', gender: 'UNSPECIFIED' })
      await route.fulfill({ json: { id: 'member-1', name: 'Ana Silva', responsible: false, primary: false, gender: 'UNSPECIFIED' } })
    } else {
      await route.fulfill({ json: [] })
    }
  })
  await page.route('**/families/me/members/member-1', async (route) => {
    if (route.request().method() === 'PATCH') {
      expect(route.request().postDataJSON()).toEqual({ responsible: true })
      await route.fulfill({ json: { id: 'member-1', name: 'Ana Silva', responsible: true, primary: false, gender: 'UNSPECIFIED' } })
    } else {
      await route.fulfill({ status: 204 })
    }
  })
  await page.goto('/')

  await page.getByLabel('Family name').fill('Family Silva')
  await page.getByRole('button', { name: 'Create family' }).focus()
  await page.keyboard.press('Enter')
  await expect(page.getByText('Family created.')).toBeVisible()
  await expect(page.getByText('No family members yet.')).toBeVisible()
  await page.getByRole('button', { name: 'Add member' }).focus()
  await page.keyboard.press('Enter')
  await page.getByLabel('Member name').fill('Ana Silva')
  await page.getByRole('dialog', { name: 'Add member' }).getByRole('button', { name: 'Add member' }).focus()
  await page.keyboard.press('Enter')
  await page.getByRole('button', { name: /^Ana Silva/ }).click()
  const responsible = page.getByRole('checkbox', { name: 'Ana Silva responsible' })
  await expect(responsible).toBeVisible()
  await responsible.focus()
  await page.keyboard.press('Space')
  await expect(responsible).toBeChecked()
  await page.getByRole('button', { name: 'Remove Ana Silva' }).focus()
  await page.keyboard.press('Enter')
  await page.getByRole('button', { name: 'Confirm removing Ana Silva' }).focus()
  await page.keyboard.press('Enter')
  await expect(page.getByText('Member removed.')).toBeVisible()
  await expect(page.getByText('No family members yet.')).toBeVisible()
})
