import { expect, test, type Page, type Route } from '@playwright/test'
import { chooseProduct, openShopping, withSummary } from './helpers'

// Feature 020: total e contagem na lista, edição e exclusão de compras (mocks, celular de 360 px).
const milk = { id: '00000000-0000-4000-8000-000000000001', name: 'Milk', category: 'dairy_eggs_deli', unit: 'litro' }
const rice = { id: '00000000-0000-4000-8000-000000000002', name: 'Rice', category: 'pantry_staples', unit: 'quilograma' }
const market = { id: '00000000-0000-4000-8000-000000000011', name: 'Market' }
const corner = { id: '00000000-0000-4000-8000-000000000012', name: 'Corner Shop' }
const older = withSummary({ id: '00000000-0000-4000-8000-000000000021', date: '2026-01-05', store: market,
  items: [{ product: milk, quantity: '0.333', unitPrice: '1.01' }, { product: milk, quantity: '2.000', unitPrice: '3.40' }] })
const newer = withSummary({ id: '00000000-0000-4000-8000-000000000022', date: '2026-03-01', store: corner,
  items: [{ product: rice, quantity: '1.000', unitPrice: '24.90' }] })

// Sem ID na tela (Feature 039): a compra é identificada por data, mercado e total.
const olderLabel = '01/05/2026 — Market — R$ 7.14'

type Purchase = typeof older
type Options = { purchases?: Purchase[]; products?: typeof milk[]; put?: (route: Route) => Promise<void>; del?: (route: Route) => Promise<void> }

async function setup(page: Page, options: Options = {}) {
  let purchases = options.purchases ?? [older, newer]
  const writes: { method: string; url: string; body: unknown }[] = []
  let reads = 0
  await page.setViewportSize({ width: 360, height: 800 })
  await page.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (r) => r.fulfill({ json: { id: 'user', email: 'person@example.com' } }))
  await page.route('**/families/me', (r) => r.fulfill({ json: { id: 'family', name: 'Family' } }))
  await page.route('**/families/me/members', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/products', (r) => r.fulfill({ json: options.products ?? [milk, rice] }))
  await page.route('**/families/me/stores', (r) => r.fulfill({ json: [market, corner] }))
  await page.route('**/families/me/shopping-list/suggestions', (route) => route.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/purchases', (r) => {
    reads++
    // Mesma ordem do backend: data mais recente primeiro (Grill Q5).
    return r.fulfill({ json: [...purchases].sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id)) })
  })
  await page.route('**/families/me/purchases/*', async (route) => {
    const request = route.request()
    const id = request.url().split('/').pop()!
    writes.push({ method: request.method(), url: request.url(), body: request.postDataJSON() })
    if (request.method() === 'PUT') {
      if (options.put) return options.put(route)
      const body = request.postDataJSON() as { date: string; storeId: string; items: { productId: string; quantity: string; unitPrice: string }[] }
      const products = options.products ?? [milk, rice]
      const updated = withSummary({ id, date: body.date, store: [market, corner].find((s) => s.id === body.storeId)!,
        items: body.items.map((item) => ({ product: products.find((p) => p.id === item.productId)!,
          quantity: Number(item.quantity).toFixed(3), unitPrice: Number(item.unitPrice).toFixed(2) })) })
      purchases = purchases.map((purchase) => purchase.id === id ? updated : purchase)
      return route.fulfill({ json: updated })
    }
    if (options.del) return options.del(route)
    purchases = purchases.filter((purchase) => purchase.id !== id)
    return route.fulfill({ status: 204 })
  })
  await page.goto('/')
  await openShopping(page, 'Purchase history')
  const list = page.locator('#purchases')
  await expect(list.getByText('01/05/2026', { exact: true })).toBeVisible()
  return {
    list, writes,
    open: (date: string, store: string) => list.getByRole('button', { name: `Show details of the purchase from ${date} at ${store}` }).click(),
    reads: () => reads,
    setPurchases: (value: Purchase[]) => { purchases = value },
    // O cartão é achado pelas ações e pelo formulário, que levam a identificação da compra no nome acessível.
    item: (label: string) => list.getByRole('listitem').filter({ has: page.locator(`[aria-label$="purchase ${label}"]`) }).first(),
  }
}

async function expectNoHorizontalScroll(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
}

test.describe('US1 — total and item count', () => {
  test('shows date, store, item count and total, newest first', async ({ page }) => {
    const { list, item, open } = await setup(page)
    const cards = list.locator('.purchase-summary')
    await expect(cards).toHaveCount(2)
    await expect(cards.nth(0)).toContainText('03/01/2026')
    await expect(cards.nth(0)).toContainText('Corner Shop')
    await expect(cards.nth(0)).toContainText('R$ 24.90')
    await expect(cards.nth(1)).toContainText('01/05/2026')
    await expect(list.getByText('Milk —')).toHaveCount(0)
    await expect(cards.nth(1)).toContainText('R$ 7.14')
    await open('01/05/2026', 'Market')
    await expect(item(olderLabel).getByText('Milk —')).toHaveCount(2)
    await expect(item(olderLabel).getByText(milk.id, { exact: false })).toHaveCount(0)
    await expectNoHorizontalScroll(page)
  })
})

test.describe('US2 — edit a purchase', () => {
  test('edits date, store and items, keeps the identity and reorders the list', async ({ page }) => {
    const { list, writes, item, open } = await setup(page)
    await open('01/05/2026', 'Market')
    await item(olderLabel).getByRole('button', { name: `Edit purchase ${olderLabel}` }).click()
    const form = list.getByRole('form', { name: `Edit purchase ${olderLabel}` })
    await expect(form.getByLabel('Edit purchase date', { exact: true })).toHaveValue('2026-01-05')
    await expect(form.getByLabel('Edit quantity 1', { exact: true })).toHaveValue('0,333')
    await expect(form.getByLabel('Edit unit price 2', { exact: true })).toHaveValue('3,40')
    await form.getByLabel('Edit purchase date', { exact: true }).fill('2026-04-01')
    await form.getByRole('combobox', { name: 'Edit purchase store', exact: true }).selectOption(corner.id)
    await form.getByRole('button', { name: 'Remove edited item 1' }).click()
    await form.getByLabel('Edit unit price 1', { exact: true }).fill('3,10')
    await form.getByRole('button', { name: 'Add edited item' }).click()
    await chooseProduct(form.getByRole('combobox', { name: 'Edit purchase product 2', exact: true }), 'Rice')
    await form.getByLabel('Edit quantity 2', { exact: true }).fill('1,5')
    await form.getByLabel('Edit unit price 2', { exact: true }).fill('10')
    await expectNoHorizontalScroll(page)
    await form.getByRole('button', { name: 'Save purchase changes' }).click()

    await expect(list.getByText('Purchase updated.')).toBeVisible()
    expect(writes).toEqual([{ method: 'PUT', url: expect.stringMatching(new RegExp(`/families/me/purchases/${older.id}$`)), body: {
      date: '2026-04-01', storeId: corner.id, items: [
        { productId: milk.id, quantity: '2.000', unitPrice: '3.10' },
        { productId: rice.id, quantity: '1.5', unitPrice: '10' },
      ],
    } }])
    const cards = list.locator('.purchase-summary')
    await expect(cards.nth(0)).toContainText('04/01/2026')
    await expect(cards.nth(0)).toContainText('R$ 21.20')
    await expect(list.getByRole('form')).toHaveCount(0)
  })
})

test.describe('US3 — delete a purchase', () => {
  test('asks in the item, keep sends nothing and delete removes the purchase', async ({ page }) => {
    const { list, writes, item, open } = await setup(page)
    await open('01/05/2026', 'Market')
    await item(olderLabel).getByRole('button', { name: `Delete purchase ${olderLabel}` }).click()
    await expect(item(olderLabel).getByText('Delete this purchase?')).toBeVisible()
    await expectNoHorizontalScroll(page)
    const keep = item(olderLabel).getByRole('button', { name: `Keep purchase ${olderLabel}` })
    expect((await keep.boundingBox())!.height).toBeGreaterThanOrEqual(44)
    await keep.click()
    await expect(item(olderLabel).getByText('Delete this purchase?')).toHaveCount(0)
    expect(writes).toEqual([])
    await item(olderLabel).getByRole('button', { name: `Delete purchase ${olderLabel}` }).click()
    await item(olderLabel).getByRole('button', { name: `Confirm delete purchase ${olderLabel}` }).click()
    await expect(list.getByText('Purchase deleted.')).toBeVisible()
    await expect(list.getByText('01/05/2026', { exact: true })).toHaveCount(0)
    await expect(list.getByText('03/01/2026', { exact: true })).toBeVisible()
    expect(writes.map((write) => write.method)).toEqual(['DELETE'])
  })
})

// Feature 078 (R4): a edição usa a mesma validação por campo da compra manual.
test.describe('078 — edit validation per field', () => {
  test('an emptied field is marked, focused and blocks the PUT; fixing it clears the mark', async ({ page }) => {
    const { list, writes, item, open } = await setup(page)
    await open('01/05/2026', 'Market')
    await item(olderLabel).getByRole('button', { name: `Edit purchase ${olderLabel}` }).click()
    const form = list.getByRole('form', { name: `Edit purchase ${olderLabel}` })
    const quantity = form.getByLabel('Edit quantity 1', { exact: true })
    await quantity.fill('')
    await form.getByRole('button', { name: 'Save purchase changes' }).click()
    await expect(quantity).toHaveAttribute('aria-invalid', 'true')
    await expect(quantity).toBeFocused()
    await expect(form.getByText('Enter a quantity greater than zero.')).toBeVisible()
    expect(writes.filter((write) => write.method === 'PUT')).toHaveLength(0)
    await quantity.fill('1')
    await expect(quantity).not.toHaveAttribute('aria-invalid', 'true')
    await expect(form.getByText('Enter a quantity greater than zero.')).toHaveCount(0)
  })
})

test.describe('088 — quick product in the edit form', () => {
  test('creates the product by name and chooses it for the edited item', async ({ page }) => {
    const tomato = { id: '00000000-0000-4000-8000-000000000031', name: 'Tomate', category: 'produce', unit: 'unidade', provisional: true }
    const quick: unknown[] = []
    await page.route('**/families/me/products/quick', (route) => {
      quick.push(route.request().postDataJSON())
      return route.fulfill({ status: 201, json: tomato })
    })
    const { list, open, item } = await setup(page)
    await open('01/05/2026', 'Market')
    await item(olderLabel).getByRole('button', { name: `Edit purchase ${olderLabel}` }).click()
    const form = list.getByRole('form', { name: `Edit purchase ${olderLabel}` })
    const box = form.getByRole('combobox', { name: 'Edit purchase product 1', exact: true })
    await box.fill('Tomate')
    await form.getByRole('option', { name: 'Add «Tomate»' }).click()
    await expect(box).toHaveValue('Tomate')
    expect(quick).toEqual([{ name: 'Tomate', category: 'produce' }])
  })
})

// Feature 089: o total da nota aparece como informação na edição, sem campo editável.
test('shows the receipt total as information in the edit form and the backend total in the list', async ({ page }) => {
  const noted = withSummary({ ...older, receiptTotal: '10.00' })
  const { list, item, open } = await setup(page, { purchases: [noted, newer] })
  const label = '01/05/2026 — Market — R$ 10.00'
  await expect(list.locator('.purchase-summary').nth(1)).toContainText('R$ 10.00')
  await open('01/05/2026', 'Market')
  await item(label).getByRole('button', { name: `Edit purchase ${label}` }).click()
  const form = list.getByRole('form', { name: `Edit purchase ${label}` })
  await expect(form).toContainText('Receipt total: R$ 10.00')
  await expect(form.getByLabel(/receipt total/i)).toHaveCount(0)
  await expectNoHorizontalScroll(page)
})
