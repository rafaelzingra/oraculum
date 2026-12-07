import { expect, test } from '@playwright/test'

test('edits only the selected namesake, shows full identifiers and allows cancellation', async ({ page }) => {
  const first = '11111111-1111-1111-1111-111111111111'
  const second = '22222222-2222-2222-2222-222222222222'
  let members = [
    { id: first, name: 'Alex', responsible: true, primary: true },
    { id: second, name: 'Alex', responsible: false, primary: false },
  ]
  let patches = 0
  await page.route('**/actuator/health', (route) => route.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (route) => route.fulfill({ json: { id: 'user-1', email: 'person@example.com' } }))
  await page.route('**/families/me', (route) => route.fulfill({ json: { id: 'family-1', name: 'Family' } }))
  await page.route('**/families/me/members', (route) => route.fulfill({ json: members }))
  await page.route(`**/families/me/members/${second}/name`, (route) => {
    patches += 1
    members = members.map((member) => member.id === second ? { ...member, name: 'Alexa' } : member)
    return route.fulfill({ json: members[1] })
  })

  await page.goto('/')
  await expect(page.getByText(first, { exact: true })).toBeVisible()
  await expect(page.getByText(second, { exact: true })).toBeVisible()
  await page.getByRole('button', { name: `Edit Alex ${second}` }).click()
  await page.getByLabel(`Edit member name ${second}`).fill('Ignored')
  await page.getByRole('button', { name: `Cancel edit ${second}` }).click()
  expect(patches).toBe(0)
  await page.getByRole('button', { name: `Edit Alex ${second}` }).click()
  await page.getByLabel(`Edit member name ${second}`).fill('Alexa')
  await page.getByRole('button', { name: `Save member ${second}` }).click()
  await expect(page.getByText('Alexa', { exact: true })).toBeVisible()
  await expect(page.getByText('Alex', { exact: true })).toBeVisible()
  expect(patches).toBe(1)
})

test('refreshes after a lost member edit response without claiming success', async ({ page }) => {
  let name = 'Original'
  let patches = 0
  await page.route('**/actuator/health', (route) => route.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (route) => route.fulfill({ json: { id: 'user-1', email: 'person@example.com' } }))
  await page.route('**/families/me', (route) => route.fulfill({ json: { id: 'family-1', name: 'Family' } }))
  await page.route('**/families/me/members', (route) => route.fulfill({
    json: [{ id: 'member-1', name, responsible: true, primary: true }],
  }))
  await page.route('**/families/me/members/member-1/name', async (route) => {
    patches += 1
    name = 'Updated'
    await route.abort()
  })
  await page.goto('/')
  await page.getByRole('button', { name: 'Edit Original' }).click()
  await page.getByLabel('Edit member name member-1').fill('Updated')
  await page.getByRole('button', { name: 'Save member member-1' }).click()
  await expect(page.getByText('Updated', { exact: true })).toBeVisible()
  await expect(page.getByText(/outcome unknown/i)).toBeVisible()
  await expect(page.getByText('Member updated.')).not.toBeVisible()
  expect(patches).toBe(1)
})
