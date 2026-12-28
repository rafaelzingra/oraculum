import { expect, test } from '@playwright/test'

const id = '11111111-1111-1111-1111-111111111111'

test('sets, rejects and clears a member birth date', async ({ page }) => {
  let member: { id: string; name: string; responsible: boolean; primary: boolean; birthDate: string | null } =
    { id, name: 'Ana', responsible: true, primary: false, gender: 'UNSPECIFIED', birthDate: null }
  const bodies: unknown[] = []
  await page.route('**/actuator/health', (route) => route.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (route) => route.fulfill({ json: { id: 'user-1', email: 'person@example.com' } }))
  await page.route('**/families/me', (route) => route.fulfill({ json: { id: 'family-1', name: 'Family' } }))
  await page.route('**/families/me/members', (route) => route.fulfill({ json: [member] }))
  await page.route(`**/families/me/members/${id}/name`, (route) => route.fulfill({ json: member }))
  await page.route(`**/families/me/members/${id}/birth-date`, (route) => {
    const body = route.request().postDataJSON() as { birthDate: string | null }
    bodies.push(body)
    if (body.birthDate === '2018-03-05') {
      member = { ...member, birthDate: body.birthDate }
      return route.fulfill({ json: member })
    }
    if (body.birthDate === null) {
      member = { ...member, birthDate: null }
      return route.fulfill({ json: member })
    }
    return route.fulfill({ status: 400, json: { error: 'Data de nascimento inválida.', code: 'INVALID_BIRTH_DATE' } })
  })

  await page.goto('/#family')
  await page.getByRole('button', { name: /^Ana/ }).click()
  await page.getByRole('button', { name: 'Edit Ana' }).click()
  const field = page.getByLabel('Birth date Ana', { exact: true })
  await expect(field).toHaveValue('')
  await expect(page.getByRole('button', { name: 'Reset birth date Ana' })).toBeDisabled()

  await field.fill('2018-03-06')
  await page.getByRole('button', { name: 'Save member Ana' }).click()
  await expect(page.getByRole('alert').filter({ hasText: 'Data de nascimento inválida.' })).toBeVisible()
  await expect(field).toBeVisible()

  await field.fill('2018-03-05')
  await page.getByRole('button', { name: 'Save member Ana' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.getByRole('button', { name: /^Ana/ }).click()
  await expect(page.getByText('Born 03/05/2018')).toBeVisible()
  expect(bodies).toEqual([{ birthDate: '2018-03-06' }, { birthDate: '2018-03-05' }])

  await page.getByRole('button', { name: 'Edit Ana' }).click()
  await expect(field).toHaveValue('2018-03-05')
  await page.getByRole('button', { name: 'Reset birth date Ana' }).click()
  await expect(field).toHaveValue('')
  await page.getByRole('button', { name: 'Save member Ana' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.getByRole('button', { name: /^Ana/ }).click()
  await expect(page.getByRole('dialog', { name: 'Ana' })).toBeVisible()
  await expect(page.getByText('Born 03/05/2018')).toHaveCount(0)
  expect(bodies[2]).toEqual({ birthDate: null })
})
