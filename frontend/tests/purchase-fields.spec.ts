import { expect, test, type Page } from '@playwright/test'
import { hasErrors, nextErrors, validateDraft } from '../src/components/PurchaseFormFields'
import { dayKey } from '../src/services/calendarDates'

// Feature 078 (US3): compra manual diz qual campo falta.
const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const stores = [{ id: uuid(2), name: 'Market' }]
const products = [{ id: uuid(1), name: 'Rice', category: 'pantry_staples', unit: 'unidade' as const }]
const good = { date: '2026-12-01', storeId: uuid(2), items: [{ productId: uuid(1), quantity: '2', unitPrice: '5,50' }] }

test('validateDraft reports each field and none for a valid draft', () => {
  expect(hasErrors(validateDraft(good, stores, products))).toBe(false)
  const bad = validateDraft({ date: '', storeId: '', items: [{ productId: '', quantity: '0', unitPrice: 'x' }] }, stores, products)
  expect(bad).toEqual({
    date: 'purchase.error_date', store: 'purchase.error_store',
    items: [{ product: 'purchase.error_product', quantity: 'purchase.error_quantity', unitPrice: 'purchase.error_price' }],
  })
  expect(validateDraft({ ...good, items: [{ ...good.items[0], quantity: '' }] }, stores, products).items[0].quantity).toBe('purchase.error_quantity')
})

test('nextErrors clears only the field that changed', () => {
  const before = { date: '', storeId: '', items: [{ productId: '', quantity: '', unitPrice: '' }] }
  const previous = validateDraft(before, stores, products)
  const after = { ...before, storeId: uuid(2) }
  const next = nextErrors(previous, before, after, validateDraft(after, stores, products))
  expect(next.store).toBeUndefined()
  expect(next.date).toBe('purchase.error_date')
  expect(next.items[0].quantity).toBe('purchase.error_quantity')
})

async function setup(page: Page) {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.route('**/actuator/health', (route) => route.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (route) => route.fulfill({ json: { id: 'user-1', email: 'person@example.com' } }))
  await page.route('**/families/me', (route) => route.fulfill({ json: { id: 'family-1', name: 'Family' } }))
  await page.route('**/families/me/members', (route) => route.fulfill({ json: [] }))
  await page.route('**/families/me/stores', (route) => route.fulfill({ json: stores }))
  await page.route('**/families/me/products', (route) => route.fulfill({ json: products }))
  await page.route('**/families/me/shopping-list**', (route) => route.fulfill({ json: [] }))
  await page.route('**/families/me/purchases', (route) => route.fulfill({ json: [] }))
}

test('manual purchase starts today, marks missing fields, focuses the first and clears on fix', async ({ page }) => {
  await setup(page)
  let posts = 0
  await page.route('**/families/me/purchases', (route) => { if (route.request().method() === 'POST') posts += 1; return route.fallback() })
  await page.goto('/#shopping-list/manual')
  const date = page.getByLabel('Purchase date')
  await expect(date).toHaveValue(dayKey(new Date()))
  await date.fill('')
  await page.getByRole('button', { name: 'Register purchase' }).click()
  expect(posts).toBe(0)
  await expect(date).toBeFocused()
  await expect(date).toHaveAttribute('aria-invalid', 'true')
  await expect(page.getByText('Enter a valid date.')).toBeVisible()
  await expect(page.getByText('Choose a store.')).toBeVisible()
  await expect(page.getByText('Choose a product.')).toBeVisible()
  await expect(page.getByText('Enter a quantity greater than zero.')).toBeVisible()
  await expect(page.getByText('Enter a valid unit price.')).toBeVisible()
  await expect(page.getByRole('alert').filter({ hasText: /Enter a valid date|Choose|Enter a/ })).toHaveCount(1)
  await date.fill('2026-12-01')
  await expect(page.getByText('Enter a valid date.')).toHaveCount(0)
  await expect(page.getByText('Choose a store.')).toBeVisible()
  await page.getByRole('combobox', { name: 'Purchase product 1' }).focus()
  await page.screenshot({ path: 'test-results/manual-errors.png' })
})

test('the focused field and the submit button are not covered by the bottom menu on 360 px', async ({ page }) => {
  await setup(page)
  await page.goto('/#shopping-list/manual')
  await page.getByLabel('Purchase date').fill('')
  // O botão flutuante "Ler cupom" saiu da compra manual na 079; resta o menu inferior.
  await expect(page.locator('.receipt-fab')).toHaveCount(0)
  await page.getByRole('button', { name: 'Register purchase' }).click()
  await page.getByLabel('Unit price 1').focus()
  const covered = async (selector: string) => page.evaluate((s) => {
    const a = document.querySelector(s)!.getBoundingClientRect()
    const b = document.querySelector('nav[aria-label="Main navigation"]')!.getBoundingClientRect()
    return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top
  }, selector)
  expect(await covered('[aria-invalid="true"]:focus')).toBe(false)
  await page.evaluate(() => { document.scrollingElement!.scrollTop = document.scrollingElement!.scrollHeight })
  expect(await covered('.form-actions .button--primary')).toBe(false)
})
