import { expect, test, type Page } from '@playwright/test'

async function signUp(page: Page, prefix: string) {
  const email = `${prefix}-${crypto.randomUUID()}@example.test`
  const password = 'Valid123!'
  expect((await page.request.post('/auth/register', { data: { email, password } })).ok()).toBe(true)
  expect((await page.request.post('/auth/login', { data: { email, password } })).ok()).toBe(true)
  expect((await page.request.put('/auth/me/language', { data: { language: 'en' } })).status()).toBe(204)
  return email
}

test('a second local account joins by the link and shares the same data', async ({ page, browser, baseURL, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.setViewportSize({ width: 360, height: 740 })
  const ownerEmail = await signUp(page, 'owner')
  const familyName = `Invite ${crypto.randomUUID().slice(0, 8)}`
  expect((await page.request.post('/families', { data: { name: familyName } })).ok()).toBe(true)
  await page.goto('/#family')
  await page.getByRole('button', { name: 'Invite person' }).click()
  const link = await page.getByLabel('Invitation link').inputValue()
  expect(link).toMatch(/\/#invite=[A-Za-z0-9_-]{43}$/)

  const guest = await browser.newContext({ baseURL, viewport: { width: 360, height: 740 } })
  try {
    const guestPage = await guest.newPage()
    const guestEmail = await signUp(guestPage, 'guest')
    await guestPage.goto(link)
    await expect(guestPage.getByRole('heading', { name: `Join ${familyName}` })).toBeVisible()
    await guestPage.getByRole('button', { name: 'Join family' }).click()
    await expect(guestPage.getByText(`You joined ${familyName}.`)).toBeVisible()
    await expect(guestPage.locator('.access-list')).toContainText(ownerEmail)
    await expect(guestPage.locator('.access-list')).toContainText(guestEmail)

    const product = await guestPage.request.post('/families/me/products', { data: { name: 'Shared milk', category: 'pantry_staples', unit: 'litro' } })
    expect(product.status()).toBe(201)

    await page.reload()
    await expect(page.locator('.access-list')).toContainText(guestEmail)
    await expect(page.getByText(/already has 2 people with access, the maximum/)).toBeVisible()
    const products = await (await page.request.get('/families/me/products')).json() as { name: string }[]
    expect(products.map((item) => item.name)).toContain('Shared milk')

    await guestPage.goto(link)
    await expect(guestPage.getByText('This invitation is no longer valid. Ask for a new link.')).toBeVisible()
  } finally {
    await guest.close()
  }
})

test('invalidated and replaced links stop working', async ({ page, browser, baseURL }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await signUp(page, 'revoker')
  expect((await page.request.post('/families', { data: { name: 'Revoke family' } })).ok()).toBe(true)
  await page.goto('/#family')
  const field = page.getByLabel('Invitation link')
  await page.getByRole('button', { name: 'Invite person' }).click()
  const replaced = await field.inputValue()
  await page.getByRole('button', { name: 'Generate new link' }).click()
  await expect(field).not.toHaveValue(replaced)
  const invalidated = await field.inputValue()
  await page.getByRole('button', { name: 'Invalidate' }).click()
  await expect(page.getByRole('button', { name: 'Invite person' })).toBeVisible()

  const visitor = await browser.newContext({ baseURL, viewport: { width: 360, height: 740 } })
  try {
    const visitorPage = await visitor.newPage()
    for (const link of [replaced, invalidated]) {
      await visitorPage.goto(link)
      await expect(visitorPage.getByText('This invitation is no longer valid. Ask for a new link.')).toBeVisible()
      await expect(visitorPage.getByText('Revoke family')).toHaveCount(0)
    }
  } finally {
    await visitor.close()
  }
})
