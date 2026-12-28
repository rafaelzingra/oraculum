import { expect, test, type Page } from '@playwright/test'

// Feature 082: com erro, a janela fica aberta com a mensagem.
const stores = [{ id: '00000000-0000-4000-8000-000000000001', name: 'Corner Shop' }]
const members = [{ id: 'm-1', name: 'Bia', responsible: false, primary: false, gender: 'UNSPECIFIED' }]

async function base(page: Page) {
  await page.route('**/actuator/health', (route) => route.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (route) => route.fulfill({ json: { id: 'user', email: 'person@example.com' } }))
  await page.route('**/families/me', (route) => route.fulfill({ json: { id: 'family', name: 'Family' } }))
  await page.route('**/families/me/members', (route) => route.fulfill({ json: members }))
  await page.route('**/families/me/stores', (route) => route.fulfill({ json: stores }))
  await page.route('**/families/me/purchases', (route) => route.fulfill({ json: [] }))
}
const failure = { status: 400, json: { error: 'Falha de teste.', code: 'INVALID' } }

test('a failed member save keeps the window open with the message', async ({ page }) => {
  await base(page)
  await page.route('**/families/me/members/m-1/name', (route) => route.fulfill(failure))
  await page.goto('/#family')
  await page.getByRole('button', { name: /^Bia/ }).click()
  await page.getByRole('button', { name: 'Edit Bia' }).click()
  await page.getByLabel('Edit member name Bia').fill('Bianca')
  await page.getByRole('button', { name: 'Save member Bia' }).click()
  const dialog = page.getByRole('dialog', { name: 'Bia' })
  await expect(dialog.getByRole('alert')).toBeVisible()
  await expect(dialog).toBeVisible()
})

test('a failed member removal keeps the window open with the message', async ({ page }) => {
  await base(page)
  await page.route('**/families/me/members/m-1', (route) => route.fulfill(failure))
  await page.goto('/#family')
  await page.getByRole('button', { name: /^Bia/ }).click()
  await page.getByRole('button', { name: 'Remove Bia' }).click()
  await page.getByRole('button', { name: 'Confirm removing Bia' }).click()
  const dialog = page.getByRole('dialog', { name: 'Bia' })
  await expect(dialog.getByRole('alert')).toBeVisible()
  await expect(page.getByRole('button', { name: /^Bia/ })).toBeVisible()
})

test('a failed market edit keeps the window open with the message', async ({ page }) => {
  await base(page)
  await page.route('**/families/me/stores/*', (route) => route.fulfill(failure))
  await page.goto('/#markets')
  await page.getByRole('button', { name: /^Corner Shop/ }).click()
  await page.getByRole('button', { name: 'Edit Corner Shop' }).click()
  await page.getByLabel('Edit store name').fill('Other')
  await page.getByRole('button', { name: 'Save store changes' }).click()
  const dialog = page.getByRole('dialog', { name: 'Corner Shop' })
  await expect(dialog.getByRole('alert')).toBeVisible()
  await expect(dialog).toBeVisible()
})

test('a failed market deletion keeps the window open with the message', async ({ page }) => {
  await base(page)
  await page.route('**/families/me/stores/*', (route) => route.fulfill(failure))
  await page.goto('/#markets')
  await page.getByRole('button', { name: /^Corner Shop/ }).click()
  await page.getByRole('button', { name: 'Delete Corner Shop' }).click()
  await page.getByRole('button', { name: 'Confirm delete Corner Shop' }).click()
  const dialog = page.getByRole('dialog', { name: 'Corner Shop' })
  await expect(dialog.getByRole('alert')).toBeVisible()
  await expect(page.getByRole('button', { name: /^Corner Shop/ })).toBeVisible()
})

test('a failed market add followed by Cancel leaves no message on the page', async ({ page }) => {
  await base(page)
  await page.route('**/families/me/stores', (route) => route.request().method() === 'POST'
    ? route.fulfill(failure) : route.fulfill({ json: stores }))
  await page.goto('/#markets')
  await page.getByRole('button', { name: 'Add store' }).click()
  const dialog = page.getByRole('dialog', { name: 'Add store' })
  await dialog.getByLabel('Store name').fill('New market')
  await dialog.getByRole('button', { name: 'Add store' }).click()
  await expect(dialog.getByRole('alert')).toBeVisible()
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click()
  await expect(dialog).toHaveCount(0)
  await expect(page.getByRole('alert')).toHaveCount(0)
})
