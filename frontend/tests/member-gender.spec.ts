import { expect, test, type Page } from '@playwright/test'
import { setupCalendar } from './calendar-support'
import { avatarEmojis, avatarFor, femaleAvatarEmojis, hashText, maleAvatarEmojis, pastelTones } from '../src/components/avatars'

// Feature 055: gênero do membro escolhe o grupo do bonequinho.

const id = '11111111-1111-1111-1111-111111111111'
const base = { id, name: 'Ana', responsible: false, primary: false, birthDate: null }

test('avatar is stable for the same id and gender', () => {
  for (const gender of ['MALE', 'FEMALE', 'UNSPECIFIED'] as const) {
    expect(avatarFor(id, gender)).toEqual(avatarFor(id, gender))
  }
})

test('male and female avatars only use their own groups', () => {
  for (let n = 0; n < 500; n += 1) {
    const key = crypto.randomUUID()
    expect(maleAvatarEmojis).toContain(avatarFor(key, 'MALE').emoji)
    expect(femaleAvatarEmojis).toContain(avatarFor(key, 'FEMALE').emoji)
  }
})

test('unspecified keeps exactly the Feature 053 result', () => {
  for (let n = 0; n < 500; n += 1) {
    const key = crypto.randomUUID()
    const hash = hashText(key)
    expect(avatarFor(key)).toEqual({
      emoji: avatarEmojis[hash % avatarEmojis.length],
      tone: pastelTones[Math.floor(hash / avatarEmojis.length) % pastelTones.length],
    })
    expect(avatarFor(key, 'UNSPECIFIED')).toEqual(avatarFor(key))
  }
})

test('changing the gender changes the emoji and keeps the color', () => {
  for (let n = 0; n < 100; n += 1) {
    const key = crypto.randomUUID()
    const tones = new Set(['MALE', 'FEMALE', 'UNSPECIFIED'].map((gender) => avatarFor(key, gender as 'MALE').tone))
    expect(tones.size).toBe(1)
    expect(avatarFor(key, 'MALE').emoji).not.toBe(avatarFor(key, 'FEMALE').emoji)
  }
})

async function openFamily(page: Page, handlers: { onPost?: (body: unknown) => void; patchGender?: (body: { gender: string }) => { status: number; json: unknown } } = {}) {
  let member: typeof base & { gender: string } = { ...base, gender: 'UNSPECIFIED' }
  let members: unknown[] = [member]
  await page.route('**/actuator/health', (route) => route.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (route) => route.fulfill({ json: { id: 'user-1', email: 'person@example.com' } }))
  await page.route('**/families/me', (route) => route.fulfill({ json: { id: 'family-1', name: 'Family' } }))
  await page.route('**/families/me/members', (route) => {
    if (route.request().method() === 'POST') {
      const body = route.request().postDataJSON() as { name: string; gender: string }
      handlers.onPost?.(body)
      const created = { id: 'new-1', name: body.name, responsible: false, primary: false, birthDate: null, gender: body.gender }
      members = [...members, created]
      return route.fulfill({ status: 201, json: created })
    }
    return route.fulfill({ json: members })
  })
  await page.route(`**/families/me/members/${id}/name`, (route) => route.fulfill({ json: member }))
  await page.route(`**/families/me/members/${id}/gender`, (route) => {
    const body = route.request().postDataJSON() as { gender: string }
    const result = handlers.patchGender?.(body) ?? { status: 200, json: { ...member, gender: body.gender } }
    if (result.status === 200) {
      member = result.json as typeof member
      members = [member]
    }
    return route.fulfill(result)
  })
  await page.goto('/#family')
}

test('registers a member with a gender', async ({ page }) => {
  const posts: unknown[] = []
  await openFamily(page, { onPost: (body) => posts.push(body) })
  await page.getByRole('button', { name: 'Add member' }).click()
  await expect(page.getByRole('combobox', { name: 'Gender', exact: true })).toHaveValue('UNSPECIFIED')
  await page.getByLabel('Member name').fill('Carlos')
  await page.getByRole('combobox', { name: 'Gender', exact: true }).selectOption('MALE')
  await page.getByRole('dialog').getByRole('button', { name: 'Add member' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByText('Carlos', { exact: true })).toBeVisible()
  expect(posts).toEqual([{ name: 'Carlos', gender: 'MALE' }])
  await page.getByRole('button', { name: 'Add member' }).click()
  await expect(page.getByRole('combobox', { name: 'Gender', exact: true })).toHaveValue('UNSPECIFIED')
})

test('edits the gender only when it changed and shows the error when saving fails', async ({ page }) => {
  const patches: string[] = []
  let fail = true
  await openFamily(page, {
    patchGender: (body) => {
      patches.push(body.gender)
      return fail ? { status: 400, json: { error: 'Gênero inválido.', code: 'INVALID_GENDER' } }
        : { status: 200, json: { ...base, gender: body.gender } }
    },
  })
  await page.getByRole('button', { name: /^Ana/ }).click()
  await page.getByRole('button', { name: 'Edit Ana' }).click()
  await page.getByRole('button', { name: 'Save member Ana' }).click()
  expect(patches).toEqual([])
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.getByRole('button', { name: /^Ana/ }).click()
  await page.getByRole('button', { name: 'Edit Ana' }).click()
  await page.getByRole('combobox', { name: 'Gender Ana' }).selectOption('FEMALE')
  await page.getByRole('button', { name: 'Save member Ana' }).click()
  await expect(page.getByRole('alert').filter({ hasText: 'Gênero inválido.' })).toBeVisible()
  await expect(page.getByRole('combobox', { name: 'Gender Ana' })).toBeVisible()
  fail = false
  await page.getByRole('button', { name: 'Save member Ana' }).click()
  await expect(page.getByRole('combobox', { name: 'Gender Ana' })).toHaveCount(0)
  expect(patches).toEqual(['FEMALE', 'FEMALE'])
})

test('the Dashboard row uses the right group for each gender', async ({ page }) => {
  const members = [
    { id: 'a1', name: 'Pai', responsible: false, primary: false, gender: 'MALE' },
    { id: 'b2', name: 'Mae', responsible: false, primary: false, gender: 'FEMALE' },
    { id: 'c3', name: 'Vovo', responsible: false, primary: false, gender: 'UNSPECIFIED' },
  ]
  await setupCalendar(page)
  await page.route('**/families/me/pantry', (route) => route.fulfill({ json: [] }))
  await page.route('**/families/me/members', (route) => route.fulfill({ json: members }))
  await page.route('**/families/me/calendar/events**', (route) => route.fulfill({ json: [] }))
  await page.route('**/families/me/calendar/special-dates**', (route) => route.fulfill({ json: [] }))
  await page.route('**/families/me/bill-reminders', (route) => route.fulfill({ json: [] }))
  await page.goto('/')
  const faces = page.locator('.avatar-face')
  await expect(faces).toHaveCount(3)
  const [male, female, unspecified] = await faces.allTextContents()
  expect(maleAvatarEmojis).toContain(male)
  expect(femaleAvatarEmojis).toContain(female)
  expect(avatarEmojis).toContain(unspecified)
})

for (const [theme, language, labels] of [
  ['dark', 'pt', { gender: 'Gênero', none: 'Não informado', male: 'Masculino', female: 'Feminino', edit: 'Editar Ana', add: 'Adicionar membro', close: 'Fechar', gender_ana: 'Gênero Ana' }],
  ['light', 'pt', { gender: 'Gênero', none: 'Não informado', male: 'Masculino', female: 'Feminino', edit: 'Editar Ana', add: 'Adicionar membro', close: 'Fechar', gender_ana: 'Gênero Ana' }],
] as const) {
  test(`360 px ${theme} theme in ${language}: gender selects fit and are tappable`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 })
    await page.addInitScript(([t, l]) => {
      window.localStorage.setItem('oraculum.theme', t)
      window.localStorage.setItem('oraculum.language', l)
    }, [theme, language])
    await openFamily(page)
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme)
    await page.getByRole('button', { name: new RegExp(`^${labels.add}`) }).click()
    const create = page.getByRole('combobox', { name: labels.gender, exact: true })
    await expect(create).toBeVisible()
    await expect(create.locator('option')).toHaveText([labels.none, labels.male, labels.female])
    expect((await create.boundingBox())!.height).toBeGreaterThanOrEqual(44)
    await page.getByRole('button', { name: labels.close, exact: true }).click()
    await page.getByRole('button', { name: /^Ana/ }).click()
    await page.getByRole('button', { name: new RegExp(`^${labels.edit}`) }).click()
    const edit = page.getByRole('combobox', { name: labels.gender_ana })
    await expect(edit).toBeVisible()
    await expect(edit.locator('option')).toHaveText([labels.none, labels.male, labels.female])
    expect((await edit.boundingBox())!.height).toBeGreaterThanOrEqual(44)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true)
  })
}
