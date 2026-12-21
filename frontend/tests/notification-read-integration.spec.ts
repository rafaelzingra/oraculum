import { expect, test, type Page } from '@playwright/test'

// Feature 060 (SC-001): o lido do sino contra o backend real, sem simular as leituras.

async function register(page: Page, email: string, password: string) {
  expect((await page.request.post('/auth/register', { data: { email, password } })).ok()).toBe(true)
  expect((await page.request.post('/auth/login', { data: { email, password } })).ok()).toBe(true)
  expect((await page.request.put('/auth/me/language', { data: { language: 'en' } })).status()).toBe(204)
}

const bell = (page: Page) => page.getByRole('button', { name: /^Notifications, / })
const notice = (page: Page) => page.getByRole('link', { name: /Bill Rent: due/ })

async function expectRead(page: Page) {
  // Só o aviso tocado conta: feriados reais dentro da janela também aparecem no sino.
  await bell(page).click()
  await expect(notice(page)).toHaveAttribute('data-read', 'true')
  await bell(page).click()
}

test('a tapped notice stays read after reopening, reloading and in a second session', async ({ page, browser }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  const email = `notice-${crypto.randomUUID()}@example.test`
  const password = 'Valid123!'
  await register(page, email, password)
  expect((await page.request.post('/families', { data: { name: 'Notice family' } })).ok()).toBe(true)
  // Vence hoje (America/Sao_Paulo): o aviso é gravado pelo próprio backend, sem Google.
  const dueDay = Number(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date()).slice(8))
  expect((await page.request.post('/families/me/bill-reminders', { data: { name: 'Rent', dueDay } })).status()).toBe(201)

  await page.goto('/#family')
  await bell(page).click()
  await expect(notice(page)).toHaveAttribute('data-read', 'false')
  const saved = page.waitForResponse((response) => response.url().endsWith('/users/me/notification-reads') && response.request().method() === 'PUT')
  await notice(page).click()
  expect((await saved).status()).toBe(204)
  await expect(page).toHaveURL(/#calendar/)
  // Sem Google conectado, a janela do dia abre com a conta; fecha para voltar ao sino.
  await expect(page.getByRole('dialog').getByText('Rent')).toBeVisible()
  await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click()

  await expectRead(page)
  await page.reload()
  await expectRead(page)

  const context = await browser.newContext()
  const other = await context.newPage()
  expect((await other.request.post('/auth/login', { data: { email, password } })).ok()).toBe(true)
  await other.goto('/#family')
  await expectRead(other)
  await context.close()
})
