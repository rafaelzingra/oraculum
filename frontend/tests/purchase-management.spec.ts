import { expect, test, type Page, type Route } from '@playwright/test'
import { openShopping, withSummary } from './helpers'

// Feature 020: total e contagem na lista, edição e exclusão de compras (mocks, celular de 360 px).
const milk = { id: '00000000-0000-4000-8000-000000000001', name: 'Milk', category: 'dairy_eggs_deli', unit: 'litro' }
const rice = { id: '00000000-0000-4000-8000-000000000002', name: 'Rice', category: 'pantry_staples', unit: 'quilograma' }
const market = { id: '00000000-0000-4000-8000-000000000011', name: 'Market' }
const corner = { id: '00000000-0000-4000-8000-000000000012', name: 'Corner Shop' }
const older = withSummary({ id: '00000000-0000-4000-8000-000000000021', date: '2026-01-05', store: market,
  items: [{ product: milk, quantity: '0.333', unitPrice: '1.01' }, { product: milk, quantity: '2.000', unitPrice: '3.40' }] })
const newer = withSummary({ id: '00000000-0000-4000-8000-000000000022', date: '2026-03-01', store: corner,
  items: [{ product: rice, quantity: '1.000', unitPrice: '24.90' }] })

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
  await openShopping(page)
  const list = page.locator('#purchases')
  await expect(list.getByText(older.id)).toBeVisible()
  return {
    list, writes,
    reads: () => reads,
    setPurchases: (value: Purchase[]) => { purchases = value },
    // O cartão é achado pelas ações e pelo formulário, que levam a identificação da compra no nome acessível.
    item: (id: string) => list.getByRole('listitem').filter({ has: page.locator(`[aria-label$="purchase ${id}"]`) }).first(),
  }
}

async function expectNoHorizontalScroll(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
}

test.describe('US1 — total and item count', () => {
  test('shows date, store, item count and total, newest first', async ({ page }) => {
    const { list, item } = await setup(page)
    const cards = list.locator('.purchase-summary')
    await expect(cards).toHaveCount(2)
    await expect(cards.nth(0)).toContainText('2026-03-01')
    await expect(cards.nth(0)).toContainText('Corner Shop')
    await expect(cards.nth(0)).toContainText('1 item')
    await expect(cards.nth(0)).toContainText('R$ 24,90')
    await expect(cards.nth(1)).toContainText('2026-01-05')
    await expect(cards.nth(1)).toContainText('2 items')
    await expect(cards.nth(1)).toContainText('R$ 7,14')
    await expect(item(older.id).getByText(milk.id, { exact: false })).toHaveCount(2)
    await expectNoHorizontalScroll(page)
  })

  test('rejects a list whose item count does not match its items', async ({ page }) => {
    await page.route('**/families/me/purchases', (r) => r.fulfill({ json: [{ ...older, itemCount: 3 }] }))
    await page.setViewportSize({ width: 360, height: 800 })
    await page.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
    await page.route('**/auth/me', (r) => r.fulfill({ json: { id: 'user', email: 'person@example.com' } }))
    await page.route('**/families/me', (r) => r.fulfill({ json: { id: 'family', name: 'Family' } }))
    await page.route('**/families/me/members', (r) => r.fulfill({ json: [] }))
    await page.route('**/families/me/products', (r) => r.fulfill({ json: [milk] }))
    await page.route('**/families/me/stores', (r) => r.fulfill({ json: [market] }))
    await page.route('**/families/me/shopping-list/suggestions', (route) => route.fulfill({ json: [] }))
    await page.route('**/families/me/shopping-list', (r) => r.fulfill({ json: [] }))
    await page.goto('/')
    await openShopping(page)
    await expect(page.getByText('Invalid purchase response.')).toBeVisible()
  })
})

test.describe('US2 — edit a purchase', () => {
  test('edits date, store and items, keeps the identity and reorders the list', async ({ page }) => {
    const { list, writes, item } = await setup(page)
    await item(older.id).getByRole('button', { name: `Edit purchase ${older.id}` }).click()
    const form = list.getByRole('form', { name: `Edit purchase ${older.id}` })
    await expect(form.getByLabel('Edit purchase date', { exact: true })).toHaveValue('2026-01-05')
    await expect(form.getByLabel('Edit quantity 1', { exact: true })).toHaveValue('0,333')
    await expect(form.getByLabel('Edit unit price 2', { exact: true })).toHaveValue('3,40')
    await form.getByLabel('Edit purchase date', { exact: true }).fill('2026-04-01')
    await form.getByRole('combobox', { name: 'Edit purchase store', exact: true }).selectOption(corner.id)
    await form.getByRole('button', { name: 'Remove edited item 1' }).click()
    await form.getByLabel('Edit unit price 1', { exact: true }).fill('3,10')
    await form.getByRole('button', { name: 'Add edited item' }).click()
    await form.getByRole('combobox', { name: 'Edit purchase product 2', exact: true }).selectOption(rice.id)
    await form.getByLabel('Edit quantity 2', { exact: true }).fill('1,5')
    await form.getByLabel('Edit unit price 2', { exact: true }).fill('10')
    await expectNoHorizontalScroll(page)
    await form.getByRole('button', { name: 'Save purchase changes' }).click()

    await expect(item(older.id).getByText('Purchase updated.')).toBeVisible()
    expect(writes).toEqual([{ method: 'PUT', url: expect.stringMatching(new RegExp(`/families/me/purchases/${older.id}$`)), body: {
      date: '2026-04-01', storeId: corner.id, items: [
        { productId: milk.id, quantity: '2.000', unitPrice: '3.10' },
        { productId: rice.id, quantity: '1.5', unitPrice: '10' },
      ],
    } }])
    const cards = list.locator('.purchase-summary')
    await expect(cards.nth(0)).toContainText('2026-04-01')
    await expect(cards.nth(0)).toContainText('2 items')
    await expect(cards.nth(0)).toContainText('R$ 21,20')
    await expect(list.getByRole('form')).toHaveCount(0)
  })

  test('cancel keeps the purchase and sends nothing', async ({ page }) => {
    const { list, writes, item } = await setup(page)
    await item(newer.id).getByRole('button', { name: `Edit purchase ${newer.id}` }).click()
    await list.getByLabel('Edit unit price 1', { exact: true }).fill('99')
    await list.getByRole('button', { name: 'Cancel purchase changes' }).click()
    await expect(list.getByRole('form')).toHaveCount(0)
    await expect(list.locator('.purchase-summary').nth(0)).toContainText('R$ 24,90')
    expect(writes).toEqual([])
  })

  test('invalid fields are reported without sending, and the last item cannot be removed', async ({ page }) => {
    const { list, writes, item } = await setup(page)
    await item(newer.id).getByRole('button', { name: `Edit purchase ${newer.id}` }).click()
    await expect(list.getByRole('button', { name: /Remove edited item/ })).toHaveCount(0)
    await list.getByLabel('Edit quantity 1', { exact: true }).fill('0')
    await list.getByRole('button', { name: 'Save purchase changes' }).click()
    await expect(item(newer.id).getByText('Enter a valid date, store, product, quantity and unit price.')).toBeVisible()
    await list.getByLabel('Edit quantity 1', { exact: true }).fill('1')
    await list.getByLabel('Edit purchase date', { exact: true }).fill('')
    await list.getByRole('button', { name: 'Save purchase changes' }).click()
    await expect(item(newer.id).getByText('Enter a valid date, store, product, quantity and unit price.')).toBeVisible()
    expect(writes).toEqual([])
  })

  test('an item whose product changed unit asks for quantity and price again', async ({ page }) => {
    const liquidRice = { ...rice, unit: 'litro' }
    const { list, writes, item } = await setup(page, { products: [milk, liquidRice] })
    await item(newer.id).getByRole('button', { name: `Edit purchase ${newer.id}` }).click()
    await expect(list.getByText('Unit changed to litro. Enter quantity and price again.')).toBeVisible()
    await expect(list.getByLabel('Edit quantity 1', { exact: true })).toHaveValue('')
    await expect(list.getByLabel('Edit unit price 1', { exact: true })).toHaveValue('')
    await list.getByRole('button', { name: 'Save purchase changes' }).click()
    await expect(item(newer.id).getByText('Enter a valid date, store, product, quantity and unit price.')).toBeVisible()
    expect(writes).toEqual([])
    await list.getByLabel('Edit quantity 1', { exact: true }).fill('2')
    await list.getByLabel('Edit unit price 1', { exact: true }).fill('5,00')
    await list.getByRole('button', { name: 'Save purchase changes' }).click()
    await expect(item(newer.id).getByText('Purchase updated.')).toBeVisible()
    await expect(item(newer.id)).toContainText('R$ 10,00')
    await expect(item(newer.id)).toContainText('2,000 litro')
  })

  test('a rejection keeps the form and says the purchase was not changed', async ({ page }) => {
    const { list, item } = await setup(page, { put: (route) => route.fulfill({ status: 400,
      json: { error: 'Referências indisponíveis.', code: 'MUTATION_REJECTED' } }) })
    await item(newer.id).getByRole('button', { name: `Edit purchase ${newer.id}` }).click()
    await list.getByLabel('Edit unit price 1', { exact: true }).fill('20')
    await list.getByRole('button', { name: 'Save purchase changes' }).click()
    await expect(item(newer.id).getByText('Purchase was not changed. Referências indisponíveis.')).toBeVisible()
    await expect(list.getByLabel('Edit unit price 1', { exact: true })).toHaveValue('20')
  })

  test('a purchase deleted meanwhile is reported and the list reloads', async ({ page }) => {
    const state = { setPurchases: (_: Purchase[]) => {} }
    const { list, item, reads, setPurchases } = await setup(page, { put: async (route) => {
      state.setPurchases([older])
      await route.fulfill({ status: 404, json: { error: 'Compra não encontrada.', code: 'NOT_FOUND' } })
    } })
    state.setPurchases = setPurchases
    const before = reads()
    await item(newer.id).getByRole('button', { name: `Edit purchase ${newer.id}` }).click()
    await list.getByRole('button', { name: 'Save purchase changes' }).click()
    await expect(list.getByText('This purchase no longer exists.')).toBeVisible()
    await expect(list.getByText(newer.id)).toHaveCount(0)
    expect(reads()).toBe(before + 1)
  })

  test('an unconfirmed response is not shown as saved, is not resent and the list reloads', async ({ page }) => {
    const { list, writes, item, reads } = await setup(page, { put: (route) => route.fulfill({ json: { ...newer, total: '1.00' } }) })
    await item(newer.id).getByRole('button', { name: `Edit purchase ${newer.id}` }).click()
    await list.getByLabel('Edit unit price 1', { exact: true }).fill('1')
    const before = reads()
    await list.getByRole('button', { name: 'Save purchase changes' }).click()
    await expect(list.getByText('Outcome unknown.', { exact: true })).toBeVisible()
    await expect(list.getByText('Purchase updated.')).toHaveCount(0)
    expect(writes).toHaveLength(1)
    expect(reads()).toBe(before + 1)
    await expect(list.locator('.purchase-summary').nth(0)).toContainText('R$ 24,90')
  })

  test('a lost response is not shown as saved and the list reloads', async ({ page }) => {
    const { list, item, reads } = await setup(page, { put: (route) => route.abort() })
    await item(newer.id).getByRole('button', { name: `Edit purchase ${newer.id}` }).click()
    const before = reads()
    await list.getByRole('button', { name: 'Save purchase changes' }).click()
    await expect(list.getByText('Outcome unknown.', { exact: true })).toBeVisible()
    expect(reads()).toBe(before + 1)
  })
})

test.describe('US3 — delete a purchase', () => {
  test('asks in the item, keep sends nothing and delete removes the purchase', async ({ page }) => {
    const { list, writes, item } = await setup(page)
    await item(older.id).getByRole('button', { name: `Delete purchase ${older.id}` }).click()
    await expect(item(older.id).getByText('Delete this purchase?')).toBeVisible()
    await expectNoHorizontalScroll(page)
    const keep = item(older.id).getByRole('button', { name: `Keep purchase ${older.id}` })
    expect((await keep.boundingBox())!.height).toBeGreaterThanOrEqual(44)
    await keep.click()
    await expect(item(older.id).getByText('Delete this purchase?')).toHaveCount(0)
    expect(writes).toEqual([])
    await item(older.id).getByRole('button', { name: `Delete purchase ${older.id}` }).click()
    await item(older.id).getByRole('button', { name: `Confirm delete purchase ${older.id}` }).click()
    await expect(list.getByText('Purchase deleted.')).toBeVisible()
    await expect(list.getByText(older.id)).toHaveCount(0)
    await expect(list.getByText(newer.id)).toBeVisible()
    expect(writes.map((write) => write.method)).toEqual(['DELETE'])
  })

  test('a purchase already deleted is reported as gone and the list reloads', async ({ page }) => {
    const state = { setPurchases: (_: Purchase[]) => {} }
    const { list, item, reads, setPurchases } = await setup(page, { del: async (route) => {
      state.setPurchases([newer])
      await route.fulfill({ status: 404, json: { error: 'Compra não encontrada.', code: 'NOT_FOUND' } })
    } })
    state.setPurchases = setPurchases
    const before = reads()
    await item(older.id).getByRole('button', { name: `Delete purchase ${older.id}` }).click()
    await item(older.id).getByRole('button', { name: `Confirm delete purchase ${older.id}` }).click()
    await expect(list.getByText('This purchase no longer exists.')).toBeVisible()
    await expect(list.getByText(older.id)).toHaveCount(0)
    expect(reads()).toBe(before + 1)
  })

  test('an unknown outcome is not shown as deleted and the list reloads', async ({ page }) => {
    const { list, writes, item, reads } = await setup(page, { del: (route) => route.fulfill({ status: 500 }) })
    const before = reads()
    await item(older.id).getByRole('button', { name: `Delete purchase ${older.id}` }).click()
    await item(older.id).getByRole('button', { name: `Confirm delete purchase ${older.id}` }).click()
    await expect(list.getByText('Outcome unknown.', { exact: true })).toBeVisible()
    await expect(list.getByText('Purchase deleted.')).toHaveCount(0)
    await expect(list.getByText(older.id)).toBeVisible()
    expect(writes).toHaveLength(1)
    expect(reads()).toBe(before + 1)
  })
})
