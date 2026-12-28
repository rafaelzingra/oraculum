import { expect, test } from '@playwright/test'

// Feature 078 (US1): remover membro pede confirmação em linha.
for (const scheme of ['light', 'dark'] as const) {
  test(`removing a member asks first and calls once only after confirming (360 px, ${scheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme })
    await page.setViewportSize({ width: 360, height: 780 })
    let deletes = 0
    await page.route('**/actuator/health', (route) => route.fulfill({ json: { status: 'UP' } }))
    await page.route('**/auth/me', (route) => route.fulfill({ json: { id: 'user-1', email: 'person@example.com' } }))
    await page.route('**/families/me', (route) => route.fulfill({ json: { id: 'family-1', name: 'Family Silva' } }))
    await page.route('**/families/me/members', (route) => route.fulfill({
      json: [{ id: 'member-1', name: 'Ana Silva', responsible: false, primary: false, gender: 'UNSPECIFIED' }],
    }))
    await page.route('**/families/me/members/member-1', async (route) => {
      if (route.request().method() === 'DELETE') deletes += 1
      await route.fulfill({ status: 204 })
    })
    await page.goto('/#family')

    await page.getByRole('button', { name: /^Ana Silva/ }).click()
    const dialog = page.getByRole('dialog', { name: 'Ana Silva' })
    await expect(dialog).toBeVisible()
    await page.getByRole('button', { name: 'Remove Ana Silva' }).click()
    await expect(dialog.getByText('Remove Ana Silva from the family?')).toBeVisible()
    expect(deletes).toBe(0)

    await page.getByRole('button', { name: 'Keep Ana Silva' }).click()
    await expect(page.getByText('Remove Ana Silva from the family?')).toBeHidden()
    await expect(page.getByRole('button', { name: 'Remove Ana Silva' })).toBeVisible()
    expect(deletes).toBe(0)

    await page.getByRole('button', { name: 'Remove Ana Silva' }).click()
    await page.getByRole('button', { name: 'Confirm removing Ana Silva' }).click()
    await expect(page.getByText('Member removed.')).toBeVisible()
    await expect(dialog).toHaveCount(0)
    expect(deletes).toBe(1)
  })
}
