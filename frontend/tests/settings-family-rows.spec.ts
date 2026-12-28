import { expect, test, type Page } from '@playwright/test'

// Feature 082 (US1): a aba Família é uma lista de linhas; ações e formulário ficam em janelas.
type Member = { id: string; name: string; responsible: boolean; primary: boolean; gender: string }

async function setup(page: Page, initial: Member[], fail = false) {
  let members = initial
  const requests = { deletes: 0, posts: 0 }
  await page.route('**/actuator/health', (route) => route.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (route) => route.fulfill({ json: { id: 'user-1', email: 'person@example.com' } }))
  await page.route('**/families/me', (route) => route.fulfill({ json: { id: 'family-1', name: 'Family Silva' } }))
  await page.route('**/families/me/members', (route) => {
    if (route.request().method() === 'POST') {
      requests.posts += 1
      if (fail) return route.fulfill({ status: 400, json: { error: 'Nome inválido.', code: 'INVALID_NAME' } })
      const body = route.request().postDataJSON() as { name: string }
      const created = { id: `m-${members.length + 1}`, name: body.name, responsible: false, primary: false, gender: 'UNSPECIFIED' }
      members = [...members, created]
      return route.fulfill({ json: created })
    }
    return route.fulfill({ json: members })
  })
  await page.route('**/families/me/members/*', (route) => {
    if (route.request().method() === 'DELETE') {
      requests.deletes += 1
      const id = route.request().url().split('/').at(-1)
      members = members.filter((member) => member.id !== id)
      return route.fulfill({ status: 204 })
    }
    return route.fulfill({ json: members[0] })
  })
  await page.goto('/#family')
  return requests
}

const ana: Member = { id: 'm-1', name: 'Ana Silva', responsible: true, primary: true, gender: 'FEMALE' }
const bia: Member = { id: 'm-2', name: 'Bia', responsible: false, primary: false, gender: 'UNSPECIFIED' }

test('lists members in rows with avatar, name and role, with no status badge and the list before the add button', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 })
  await setup(page, [ana, bia])
  await expect(page.getByText('Authenticated')).toHaveCount(0)
  await expect(page.locator('.session-state')).toHaveCount(0)
  const row = page.getByRole('button', { name: /^Ana Silva/ })
  await expect(row.locator('.avatar-face')).toBeVisible()
  await expect(row).toContainText('Primary responsible')
  expect((await row.boundingBox())!.height).toBeGreaterThanOrEqual(44)
  const add = page.getByRole('button', { name: 'Add member' })
  expect((await row.boundingBox())!.y).toBeLessThan((await add.boundingBox())!.y)
  await expect(page.getByLabel('Member name')).toHaveCount(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
})

test('the member window offers the actions and keeps the removal confirmation inside it', async ({ page }) => {
  const requests = await setup(page, [ana, bia])
  await page.getByRole('button', { name: /^Bia/ }).click()
  const dialog = page.getByRole('dialog', { name: 'Bia' })
  await expect(dialog.getByRole('button', { name: 'Edit Bia' })).toBeVisible()
  await expect(dialog.getByRole('checkbox', { name: 'Bia responsible' })).toBeVisible()
  await expect(dialog.getByRole('button', { name: 'Remove Bia' })).toBeVisible()
  await dialog.getByRole('button', { name: 'Remove Bia' }).click()
  await expect(dialog.getByText('Remove Bia from the family?')).toBeVisible()
  await dialog.getByRole('button', { name: 'Keep Bia' }).click()
  await expect(dialog).toBeVisible()
  expect(requests.deletes).toBe(0)
  await dialog.getByRole('button', { name: 'Remove Bia' }).click()
  await dialog.getByRole('button', { name: 'Confirm removing Bia' }).click()
  await expect(dialog).toHaveCount(0)
  await expect(page.getByRole('button', { name: /^Bia/ })).toHaveCount(0)
  expect(requests.deletes).toBe(1)
})

test('Add member creates the member and closes the window', async ({ page }) => {
  await setup(page, [ana])
  await page.getByRole('button', { name: 'Add member' }).click()
  const dialog = page.getByRole('dialog', { name: 'Add member' })
  await dialog.getByLabel('Member name').fill('Caio')
  await dialog.getByRole('button', { name: 'Add member' }).click()
  await expect(dialog).toHaveCount(0)
  await expect(page.getByRole('button', { name: /^Caio/ })).toBeVisible()
})

test('a failed add keeps the window open with the error', async ({ page }) => {
  await setup(page, [ana], true)
  await page.getByRole('button', { name: 'Add member' }).click()
  const dialog = page.getByRole('dialog', { name: 'Add member' })
  await dialog.getByLabel('Member name').fill('Caio')
  await dialog.getByRole('button', { name: 'Add member' }).click()
  await expect(dialog.getByRole('alert')).toBeVisible()
  await expect(dialog).toBeVisible()
})
