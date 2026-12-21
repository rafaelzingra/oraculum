import { expect, test, type Page } from '@playwright/test'

test.use({ viewport: { width: 360, height: 740 } })

// Feature 058: avisos, lista e Dashboard sem tantos cartões.
async function setup(page: Page) {
  await page.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (r) => r.fulfill({ json: { id: 'user', email: 'person@example.com' } }))
  await page.route('**/families/me', (r) => r.fulfill({ json: { id: 'family', name: 'Family' } }))
  await page.route('**/families/me/members', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/products', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/stores', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/purchases', (r) => r.fulfill({ json: [] }))
}

for (const theme of ['light', 'dark']) {
  test(`messages are plain lines with a marker in the ${theme} theme`, async ({ page }) => {
    await page.addInitScript((stored) => window.localStorage.setItem('oraculum.theme', stored), theme)
    await setup(page)
    await page.goto('/#shopping-list/manual')
    const messages = page.locator('#register-purchase .message')
    await expect(messages).toHaveCount(2)
    for (const message of await messages.all()) {
      await expect(message).toHaveAttribute('role', 'status')
      await expect(message).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
      await expect(message).toHaveCSS('border-top-width', '0px')
      await expect(message).toHaveCSS('font-size', '12.8px')
      expect(await message.evaluate((el) => getComputedStyle(el, '::before').borderTopLeftRadius)).toBe('50%')
    }
    const [first, second] = [(await messages.nth(0).boundingBox())!, (await messages.nth(1).boundingBox())!]
    expect(second.y - (first.y + first.height)).toBeGreaterThanOrEqual(0)
    expect(second.y - (first.y + first.height)).toBeLessThanOrEqual(8)
  })
}

test('each message tone has its own color', async ({ page }) => {
  await setup(page)
  await page.goto('/#shopping-list/manual')
  const colors = await page.evaluate(() => ['info', 'success', 'warning', 'error'].map((tone) => {
    const note = document.createElement('div')
    note.className = `message message--${tone}`
    document.body.appendChild(note)
    return getComputedStyle(note).color
  }))
  expect(colors).toEqual(['rgb(102, 109, 122)', 'rgb(4, 120, 87)', 'rgb(146, 64, 14)', 'rgb(185, 28, 28)'])
})
