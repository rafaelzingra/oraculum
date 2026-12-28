import { expect, test } from '@playwright/test'

test('edits only the selected namesake, tells namesakes apart without IDs and allows cancellation', async ({ page }) => {
  const first = '11111111-1111-1111-1111-111111111111'
  const second = '22222222-2222-2222-2222-222222222222'
  let members = [
    { id: first, name: 'Alex', responsible: true, primary: true, gender: 'UNSPECIFIED' },
    { id: second, name: 'Alex', responsible: false, primary: false, gender: 'UNSPECIFIED' },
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

  await page.goto('/#family')
  await expect(page.getByText('Alex (1 of 2)', { exact: true })).toBeVisible()
  await expect(page.getByText('Alex (2 of 2)', { exact: true })).toBeVisible()
  await expect(page.getByText(first)).toHaveCount(0)
  await expect(page.getByText(second)).toHaveCount(0)
  await page.getByRole('button', { name: /^Alex \(2 of 2\)/ }).click()
  await expect(page.getByRole('dialog', { name: 'Alex (2 of 2)' })).toBeVisible()
  await page.getByRole('button', { name: `Edit Alex (2 of 2)` }).click()
  await page.getByLabel(`Edit member name Alex (2 of 2)`).fill('Ignored')
  await page.getByRole('button', { name: `Cancel edit Alex (2 of 2)` }).click()
  expect(patches).toBe(0)
  await page.getByRole('button', { name: `Edit Alex (2 of 2)` }).click()
  await page.getByLabel(`Edit member name Alex (2 of 2)`).fill('Alexa')
  await page.getByRole('button', { name: `Save member Alex (2 of 2)` }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByText('Alexa', { exact: true })).toBeVisible()
  await expect(page.getByText('Alex', { exact: true })).toBeVisible()
  expect(patches).toBe(1)
})
