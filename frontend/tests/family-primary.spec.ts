import { expect, test } from '@playwright/test'

test('selects, replaces and removes a primary while retaining other responsibles', async ({ page }) => {
  let members = [
    { id: 'one', name: 'Alex', responsible: true, primary: false },
    { id: 'two', name: 'Alex', responsible: true, primary: false },
  ]
  await page.route('**/actuator/health', (route) => route.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (route) => route.fulfill({ json: { id: 'user-1', email: 'person@example.com' } }))
  await page.route('**/families/me', (route) => route.fulfill({ json: { id: 'family-1', name: 'Family' } }))
  await page.route('**/families/me/members', (route) => route.fulfill({ json: members }))
  await page.route('**/families/me/members/*/primary', (route) => {
    const id = route.request().url().split('/').at(-2)
    members = members.map((member) => ({ ...member, primary: member.id === id }))
    return route.fulfill({ json: members })
  })
  await page.route('**/families/me/primary-responsible', (route) => {
    members = members.map((member) => ({ ...member, primary: false }))
    return route.fulfill({ json: members })
  })
  await page.goto('/')
  await expect(page.getByText('No primary responsible selected.')).toBeVisible()
  await page.getByRole('button', { name: 'Make Alex one primary' }).click()
  await expect(page.getByText('Primary responsible: Alex one')).toBeVisible()
  await page.getByRole('button', { name: 'Make Alex two primary' }).click()
  await expect(page.getByText('Primary responsible: Alex two')).toBeVisible()
  await expect(page.getByRole('checkbox', { name: 'Alex one responsible' })).toBeChecked()
  await expect(page.getByRole('checkbox', { name: 'Alex two responsible' })).toBeChecked()
  await page.getByRole('button', { name: 'Remove primary designation' }).click()
  await expect(page.getByText('No primary responsible selected.')).toBeVisible()
})

test('prevents overlapping member mutations while a primary selection is pending', async ({ page }) => {
  let releaseSelection = () => {}
  const selectionReleased = new Promise<void>((resolve) => { releaseSelection = resolve })
  let members = [
    { id: 'one', name: 'First', responsible: true, primary: false },
    { id: 'two', name: 'Second', responsible: true, primary: false },
  ]
  await page.route('**/actuator/health', (route) => route.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (route) => route.fulfill({ json: { id: 'user-1', email: 'person@example.com' } }))
  await page.route('**/families/me', (route) => route.fulfill({ json: { id: 'family-1', name: 'Family' } }))
  await page.route('**/families/me/members', (route) => route.fulfill({ json: members }))
  await page.route('**/families/me/members/*/primary', async (route) => {
    const id = route.request().url().split('/').at(-2)
    if (id === 'one') await selectionReleased
    members = members.map((member) => ({ ...member, primary: member.id === id }))
    await route.fulfill({ json: members })
  })
  await page.goto('/')
  await page.getByRole('button', { name: 'Make First primary' }).click()
  await expect(page.getByRole('button', { name: 'Make Second primary' })).toBeDisabled()
  await expect(page.getByRole('button', { name: 'Add member' })).toBeDisabled()
  await expect(page.getByRole('button', { name: 'Edit Second' })).toBeDisabled()
  await expect(page.getByRole('checkbox', { name: 'Second responsible' })).toBeDisabled()
  await expect(page.getByRole('button', { name: 'Remove Second' })).toBeDisabled()
  releaseSelection()
  await expect(page.getByText('Primary responsible: First')).toBeVisible()
  await page.getByRole('button', { name: 'Make Second primary' }).click()
  await expect(page.getByText('Primary responsible: Second')).toBeVisible()
})

test('prevents primary selection while a member update is pending', async ({ page }) => {
  let releaseUpdate = () => {}
  const updateReleased = new Promise<void>((resolve) => { releaseUpdate = resolve })
  await page.route('**/actuator/health', (route) => route.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (route) => route.fulfill({ json: { id: 'user-1', email: 'person@example.com' } }))
  await page.route('**/families/me', (route) => route.fulfill({ json: { id: 'family-1', name: 'Family' } }))
  await page.route('**/families/me/members', (route) => route.fulfill({
    json: [{ id: 'one', name: 'Alex', responsible: true, primary: false }],
  }))
  await page.route('**/families/me/members/one/name', async (route) => {
    await updateReleased
    await route.fulfill({ json: { id: 'one', name: 'Alex updated', responsible: true, primary: false } })
  })
  await page.goto('/')
  await page.getByRole('button', { name: 'Edit Alex' }).click()
  await page.getByLabel('Edit member name one').fill('Alex updated')
  await page.getByRole('button', { name: 'Save member one' }).click()
  await expect(page.getByRole('button', { name: 'Make Alex primary' })).toBeDisabled()
  releaseUpdate()
  await expect(page.getByRole('button', { name: 'Make Alex updated primary' })).toBeEnabled()
})

test('keeps member controls disabled during recovery from an unknown primary result', async ({ page }) => {
  let releaseRefresh = () => {}
  const refreshReleased = new Promise<void>((resolve) => { releaseRefresh = resolve })
  let selected = false
  await page.route('**/actuator/health', (route) => route.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (route) => route.fulfill({ json: { id: 'user-1', email: 'person@example.com' } }))
  await page.route('**/families/me', (route) => route.fulfill({ json: { id: 'family-1', name: 'Family' } }))
  await page.route('**/families/me/members', async (route) => {
    if (selected) await refreshReleased
    await route.fulfill({ json: [{ id: 'one', name: 'Alex', responsible: true, primary: selected }] })
  })
  await page.route('**/families/me/members/one/primary', async (route) => {
    selected = true
    await route.abort()
  })
  await page.goto('/')
  await page.getByRole('button', { name: 'Make Alex primary' }).click()
  await expect(page.getByText(/outcome unknown/i)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Add member' })).toBeDisabled()
  await expect(page.getByRole('button', { name: 'Make Alex primary' })).toBeDisabled()
  releaseRefresh()
  await expect(page.getByText('Primary responsible: Alex')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Add member' })).toBeEnabled()
})

test('lost primary selection response refreshes without retrying or claiming success', async ({ page }) => {
  let selected = false
  let attempts = 0
  await page.route('**/actuator/health', (route) => route.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (route) => route.fulfill({ json: { id: 'user-1', email: 'person@example.com' } }))
  await page.route('**/families/me', (route) => route.fulfill({ json: { id: 'family-1', name: 'Family' } }))
  await page.route('**/families/me/members', (route) => route.fulfill({
    json: [{ id: 'one', name: 'Alex', responsible: true, primary: selected }],
  }))
  await page.route('**/families/me/members/one/primary', async (route) => {
    attempts += 1
    selected = true
    await route.abort()
  })
  await page.goto('/')
  await page.getByRole('button', { name: 'Make Alex primary' }).click()
  await expect(page.getByText('Primary responsible: Alex')).toBeVisible()
  await expect(page.getByText(/outcome unknown/i)).toBeVisible()
  await expect(page.getByText('Primary updated.')).not.toBeVisible()
  expect(attempts).toBe(1)
})

test('persists family and primary member management through the real backend', async ({ page, request }) => {
  const health = await request.get('/actuator/health')
  expect(health.ok()).toBe(true)
  const unique = `${Date.now()}-${Math.floor(Math.random() * 100000)}`
  await page.goto('/')
  await page.getByLabel('Email').fill(`primary-${unique}@example.com`)
  await page.getByLabel('Password').fill('Valid123!')
  await page.getByRole('button', { name: 'Register' }).click()
  await expect(page.getByText('Account created.')).toBeVisible()
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await page.getByLabel('Family name').fill('Original family')
  await page.getByRole('button', { name: 'Create family' }).click()
  await page.getByRole('button', { name: 'Edit family' }).click()
  await page.getByLabel('Edit family name').fill('Updated family')
  await page.getByRole('button', { name: 'Save family' }).click()
  await expect(page.getByText('Family updated.')).toBeVisible()
  for (const name of ['First', 'Second']) {
    await page.getByLabel('Member name').fill(name)
    await page.getByRole('button', { name: 'Add member' }).click()
    await page.getByRole('checkbox', { name: `${name} responsible` }).click()
    await expect(page.getByRole('checkbox', { name: `${name} responsible` })).toBeChecked()
  }
  await page.getByRole('button', { name: 'Make First primary' }).click()
  await expect(page.getByText('Primary responsible: First')).toBeVisible()
  await page.getByRole('button', { name: 'Edit First' }).click()
  const edit = page.getByLabel(/^Edit member name /)
  await edit.fill('First renamed')
  await page.getByRole('button', { name: /^Save member / }).click()
  await expect(page.getByText('Primary responsible: First renamed')).toBeVisible()
  await page.reload()
  await expect(page.getByText('Updated family', { exact: true })).toBeVisible()
  await expect(page.getByText('Primary responsible: First renamed')).toBeVisible()
  await page.getByRole('button', { name: 'Make Second primary' }).click()
  await expect(page.getByText('Primary responsible: Second')).toBeVisible()
  await expect(page.getByRole('checkbox', { name: 'First renamed responsible' })).toBeChecked()
  await page.getByRole('button', { name: 'Remove primary designation' }).click()
  await expect(page.getByText('No primary responsible selected.')).toBeVisible()
})
