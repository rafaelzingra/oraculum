import { expect, test, type Page } from '@playwright/test'
import { openBulk, openReceiptItem, openShopping, withSummary } from './helpers'

// Feature 080: revisão compacta do cupom (linhas fechadas, um item aberto, resumo e lote recolhido).

const accessKey = '35261212345678000195650010000001231123456784'
const store = { id: '00000000-0000-4000-8000-000000000001', name: 'Market' }
const rice = { id: '00000000-0000-4000-8000-000000000011', name: 'Rice', category: 'pantry_staples', unit: 'unidade' }
const coffee = { id: '00000000-0000-4000-8000-000000000013', name: 'Coffee', category: 'pantry_staples', unit: 'grama' }

type Item = { description: string; quantity: string; unit: string; unitPrice: string; suggestedProduct: typeof rice | null; matchSource?: 'description' }
const riceItem = (n: number): Item => ({
  description: `ARROZ TIPO ${n} 5KG`, quantity: '1', unit: 'UN', unitPrice: '24.90', suggestedProduct: rice, matchSource: 'description',
})
/** 14 itens: o 4 (café, quantidade do cupom com 4 casas que a revisão não aceita) e o 8 (queijo, sem produto na família) ficam pendentes. */
function fourteen(): Item[] {
  return Array.from({ length: 14 }, (_, i) => {
    if (i === 3) return { description: 'CAFE TORRADO 500G', quantity: '1.2345', unit: 'G', unitPrice: '18.40', suggestedProduct: coffee, matchSource: 'description' as const }
    if (i === 7) return { description: 'ZZ ALPHA ITEM', quantity: '1', unit: 'UN', unitPrice: '9.90', suggestedProduct: null }
    return riceItem(i + 1)
  })
}

type Body = { date: string; storeId?: string; newProducts?: { key: string; name: string; category: string; unit: string }[]; items: { productId?: string; newProductKey?: string; quantity: string; unitPrice: string }[] }

const milk = { id: '00000000-0000-4000-8000-000000000014', name: 'Leite Integral', category: 'dairy_eggs_deli', unit: 'unidade' }

async function open(page: Page, items: Item[], width = 360, options: { language?: 'pt' | 'en'; theme?: 'light' | 'dark'; withMilk?: boolean; unknownStore?: boolean } = {}) {
  await page.setViewportSize({ width, height: 740 })
  await page.addInitScript(([language, theme]) => {
    if (language) window.localStorage.setItem('oraculum.language', language)
    if (theme) window.localStorage.setItem('oraculum.theme', theme)
  }, [options.language ?? null, options.theme ?? null])
  await page.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (r) => r.fulfill({ json: { id: 'user', email: 'person@example.com' } }))
  await page.route('**/families/me', (r) => r.fulfill({ json: { id: 'family', name: 'Family' } }))
  await page.route('**/families/me/members', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/products', (r) => r.fulfill({ json: options.withMilk ? [rice, coffee, milk] : [rice, coffee] }))
  await page.route('**/families/me/stores', (r) => r.fulfill({ json: [store] }))
  await page.route('**/families/me/shopping-list/suggestions', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list', (r) => r.fulfill({ json: [] }))
  const writes: Body[] = []
  await page.route('**/families/me/purchases', (route) => {
    if (route.request().method() === 'GET') return route.fulfill({ json: [] })
    const body = route.request().postDataJSON() as Body
    writes.push(body)
    return route.fulfill({ status: 201, json: withSummary({
      id: '00000000-0000-4000-8000-000000000099', date: '2026-12-12', store,
      items: body.items.map((item) => ({
        product: item.productId ? [rice, coffee].find((product) => product.id === item.productId)
          : (() => {
            const index = body.newProducts!.findIndex((product) => product.key === item.newProductKey)
            return { id: `00000000-0000-4000-8000-000000001${String(index).padStart(3, '0')}`, ...body.newProducts![index], key: undefined }
          })(),
        quantity: item.quantity, unitPrice: item.unitPrice,
      })),
    }) })
  })
  await page.route('**/families/me/receipt-imports', (r) => r.fulfill({ json: {
    accessKey, issueDate: '2026-12-12', issuerName: 'MERCADO EXEMPLO LTDA', alreadyImported: false, items, suggestedStore: options.unknownStore ? null : store } }))
  if (options.language) {
    await page.goto('/#shopping-list/receipt')
    await page.locator('input[type=file]').nth(1).setInputFiles('tests/fixtures/receipt-qr.png')
  } else {
    await page.goto('/')
    await openShopping(page, 'Read receipt')
    await page.getByLabel('Take photo').setInputFiles('tests/fixtures/receipt-qr.png')
  }
  await expect(page.getByTestId('receipt-line').first()).toBeVisible()
  return { writes }
}

const rows = (page: Page) => page.locator('.receipt-row')
const noHorizontalScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)

test.describe('US1 — compact lines', () => {
  test('pending items come first with the reason and the 14 closed lines are compact', async ({ page }) => {
    await open(page, fourteen())
    await expect(rows(page)).toHaveCount(14)
    await expect(rows(page).nth(0)).toHaveAttribute('aria-label', 'Item 4: Coffee, Quantity or price missing')
    await expect(page.getByTestId('receipt-line').nth(0).locator('.receipt-badge--attention')).toHaveText('Quantity or price missing')
    await expect(rows(page).nth(1)).toHaveAttribute('aria-label', 'Item 8: Zz alpha item, Category Other')
    await expect(rows(page).nth(2)).toHaveAttribute('aria-label', /^Item 1: Rice, Ready$/)
    await expect(rows(page).nth(0)).toHaveAttribute('aria-expanded', 'false')
    const first = (await rows(page).first().boundingBox())!
    const last = (await rows(page).last().boundingBox())!
    expect(last.y + last.height - first.y).toBeLessThanOrEqual(1400)
    // A primeira pendência aparece sem rolar a lista, a partir do início da revisão.
    await page.locator('.receipt-review').scrollIntoViewIfNeeded()
    await page.evaluate(() => document.querySelector('.receipt-review')!.scrollIntoView({ block: 'start' }))
    const top = (await rows(page).first().boundingBox())!
    expect(top.y + top.height).toBeLessThanOrEqual(740 - 80)
    expect(first.height).toBeGreaterThanOrEqual(44)
  })

  for (const width of [360, 768, 1440]) {
    test(`no horizontal scroll with open item at ${width}px`, async ({ page }) => {
      await open(page, fourteen(), width)
      expect(await noHorizontalScroll(page)).toBe(true)
      await rows(page).first().click()
      expect(await noHorizontalScroll(page)).toBe(true)
    })
  }

  test('one item open at a time, Enter and Space open, closing reorders but typing does not', async ({ page }) => {
    await open(page, fourteen())
    const secondRow = page.locator('[data-line-id="0"] .receipt-row')
    await secondRow.focus()
    await page.keyboard.press('Enter')
    await expect(secondRow).toHaveAttribute('aria-expanded', 'true')
    await page.locator('[data-line-id="1"] .receipt-row').focus()
    await page.keyboard.press('Space')
    await expect(page.locator('[data-line-id="1"] .receipt-row')).toHaveAttribute('aria-expanded', 'true')
    await expect(secondRow).toHaveAttribute('aria-expanded', 'false')
    await expect(page.locator('.receipt-row[aria-expanded="true"]')).toHaveCount(1)

    // Digitar não reordena: o item 1 (pronto) fica com a pendência ao vivo, mas na mesma posição; fechar reordena.
    await openReceiptItem(page, 1)
    await page.getByLabel('Receipt item 1 quantity').fill('')
    await expect(page.locator('[data-line-id="0"] .receipt-badge--attention')).toHaveText('Quantity or price missing')
    await expect(rows(page).nth(0)).toHaveAttribute('aria-label', /^Item 4:/)
    await expect(rows(page).nth(2)).toHaveAttribute('aria-label', /^Item 1:/)
    await expect(rows(page).nth(3)).toHaveAttribute('aria-label', /^Item 2:/)
    await page.locator('[data-line-id="0"] .receipt-row').click()
    await expect(rows(page).nth(0)).toHaveAttribute('aria-label', /^Item 1:/)
    })

  test('summary counts the whole receipt and announces only after a debounce', async ({ page }) => {
    await open(page, fourteen())
    const summary = page.locator('.receipt-summary')
    await expect(summary).toHaveText('14 items · 12 ready · 1 new product · R$ 308.70')
    await openReceiptItem(page, 1)
    await page.getByLabel('Receipt item 1 quantity').fill('2')
    await expect(summary).toContainText('R$ 333.60')
    const status = page.getByTestId('receipt-summary-status')
    await expect(status).not.toContainText('R$ 333.60')
    await expect(status).toContainText('R$ 333.60', { timeout: 3000 })
  })

  test('summary uses the singular for one item', async ({ page }) => {
    await open(page, [riceItem(1)])
    await expect(page.locator('.receipt-summary')).toHaveText('1 item · 1 ready · 0 new products · R$ 24.90')
  })
})

test.describe('US2 — open item', () => {
  test('new product is created once per item with short visible labels and accessible names', async ({ page }) => {
    await open(page, fourteen())
    await openReceiptItem(page, 8)
    const line = page.locator('[data-line-id="7"]')
    await expect(line.getByText('Create new product', { exact: true })).toHaveCount(1)
    await expect(line.getByLabel('Receipt item 8 name for new product')).toBeVisible()
    await expect(line.locator('label.field > span', { hasText: /^Name$/ })).toBeVisible()
    await expect(line.locator('label.field > span', { hasText: /^Quantity$/ })).toBeVisible()
    await openReceiptItem(page, 1)
    const first = page.locator('[data-line-id="0"]')
    await expect(first.getByRole('combobox', { name: 'Receipt item 1 product' })).toBeVisible()
    await expect(first.getByRole('button', { name: 'Create with other data' })).toBeVisible()
  })

  test('unit without equivalence and category Other only highlight and never block', async ({ page }) => {
    const { writes } = await open(page, [
      { description: 'ZZ ALPHA ITEM', quantity: '1', unit: 'UN', unitPrice: '3.00', suggestedProduct: null },
      { ...riceItem(2), unit: 'KG', description: 'ARROZ KG' },
    ])
    await page.getByLabel('Receipt store').selectOption(`s:${store.id}`)
    await openReceiptItem(page, 2)
    await page.getByLabel('Receipt item 2 quantity').fill('1')
    await page.getByLabel('Receipt item 2 unit price').fill('2')
    await page.locator('[data-line-id="1"] .receipt-row').click()
    await expect(page.locator('[data-line-id="1"] .receipt-badge--attention')).toHaveText('Unit differs from the receipt')
    await expect(page.locator('[data-line-id="0"] .receipt-badge--attention')).toHaveText('Category Other')
    await expect(page.getByRole('button', { name: 'Confirm purchase' })).toBeEnabled()
    await page.getByRole('button', { name: 'Confirm purchase' }).click()
    await expect(page.getByText('Purchase imported from the receipt.')).toBeVisible()
    expect(writes[0].items).toHaveLength(2)
  })

  test('confirming with an invalid field opens the first pending item and focuses the field', async ({ page }) => {
    await open(page, fourteen())
    await page.getByLabel('Receipt store').selectOption(`s:${store.id}`)
    await page.getByRole('button', { name: 'Confirm purchase' }).click()
    await expect(page.locator('.receipt-row[aria-expanded="true"]')).toHaveCount(1)
    await expect(page.locator('[data-line-id="3"] .receipt-row')).toHaveAttribute('aria-expanded', 'true')
    await expect(page.getByLabel('Receipt item 4 quantity')).toBeFocused()
  })

  test('invalid date or store focuses the top field and opens no item', async ({ page }) => {
    await open(page, fourteen(), 360, { unknownStore: true })
    await openReceiptItem(page, 4)
    await page.getByRole('button', { name: 'Confirm purchase' }).click()
    await expect(page.getByLabel('Receipt store')).toBeFocused()
    await expect(page.locator('.receipt-row[aria-expanded="true"]')).toHaveCount(0)
  })

  test('a repeated new product name opens the group owner and the other line counts as ready', async ({ page }) => {
    await open(page, [
      { description: 'ZZ LEITE UHT', quantity: '1', unit: 'UN', unitPrice: '3.00', suggestedProduct: null },
      { description: 'ZZ LEITE UHT', quantity: '2', unit: 'UN', unitPrice: '3.00', suggestedProduct: null },
      riceItem(3),
    ])
    await page.getByLabel('Receipt store').selectOption(`s:${store.id}`)
    await openReceiptItem(page, 1)
    await page.getByLabel('Receipt item 1 name for new product').fill('Rice')
    await page.getByRole('button', { name: 'Confirm purchase' }).click()
    await expect(page.locator('[data-line-id="0"] .receipt-row')).toHaveAttribute('aria-expanded', 'true')
    await expect(page.getByLabel('Receipt item 1 name for new product')).toBeFocused()
    await expect(page.locator('.receipt-summary')).toContainText('2 ready')
  })

  test('applying a similar product does not reorder until the item closes', async ({ page }) => {
    await open(page, [
      { description: 'LEITE INTEGRAL UHT 1L', quantity: '1', unit: 'UN', unitPrice: '3.00', suggestedProduct: null },
      riceItem(2),
    ], 360, { withMilk: true })
    const order = () => rows(page).evaluateAll((els) => els.map((el) => /^Item (\d+):/.exec(el.getAttribute('aria-label')!)![1]))
    const before = await order()
    await openReceiptItem(page, 1)
    const similar = page.locator('[data-line-id="0"] .receipt-similar button', { hasText: 'Leite Integral' })
    await expect(similar).toHaveCount(1)
    await similar.click()
    await expect(page.getByLabel('Receipt item 1 product')).toHaveValue('Leite Integral')
    await expect(page.locator('[data-line-id="0"] .receipt-row')).toHaveAttribute('aria-label', /^Item 1: Leite Integral, Ready$/)
    expect(await order()).toEqual(before)
    await page.locator('[data-line-id="0"] .receipt-row').click()
    await expect(page.locator('[data-line-id="0"] .receipt-row')).toHaveAttribute('aria-label', /^Item 1: Leite Integral, Ready$/)
    expect((await order()).slice(-2)).toContain('1')
  })
})

test.describe('Confirmation jump', () => {
  const twentyFive = () => Array.from({ length: 25 }, (_, i) => riceItem(i + 1))

  test('an invalid item that moves to the first page when the list is reordered opens there', async ({ page }) => {
    await open(page, twentyFive())
    await page.getByLabel('Receipt store').selectOption(`s:${store.id}`)
    await page.getByRole('button', { name: 'Next page' }).click()
    await openReceiptItem(page, 22)
    await page.getByLabel('Receipt item 22 quantity').fill('')
    await page.getByRole('button', { name: 'Confirm purchase' }).click()
    await expect(page.getByText('Page 1 of 2')).toBeVisible()
    await expect(page.getByLabel('Receipt item 22 quantity')).toBeFocused()
    await expect(rows(page).nth(0)).toHaveAttribute('aria-label', /^Item 22:/)
  })

  test('with the filter on, confirming clears it and opens the first blocking item', async ({ page }) => {
    await open(page, fourteen())
    await page.getByLabel('Receipt store').selectOption(`s:${store.id}`)
    await openBulk(page)
    await page.getByLabel('Show only items in Other').check()
    await expect(page.getByTestId('receipt-line')).toHaveCount(1)
    await page.getByRole('button', { name: 'Confirm purchase' }).click()
    await expect(page.getByLabel('Show only items in Other')).not.toBeChecked()
    await expect(page.getByTestId('receipt-line')).toHaveCount(14)
    await expect(page.getByLabel('Receipt item 4 quantity')).toBeFocused()
  })

  test('with an item open and another invalid one that changes position, the first in the new order opens', async ({ page }) => {
    await open(page, fourteen())
    await page.getByLabel('Receipt store').selectOption(`s:${store.id}`)
    await openReceiptItem(page, 1)
    await page.getByLabel('Receipt item 1 quantity').fill('')
    await page.getByRole('button', { name: 'Confirm purchase' }).click()
    await expect(page.locator('.receipt-row[aria-expanded="true"]')).toHaveCount(1)
    await expect(page.locator('[data-line-id="0"] .receipt-row')).toHaveAttribute('aria-expanded', 'true')
    await expect(page.getByLabel('Receipt item 1 quantity')).toBeFocused()
  })
})

test.describe('US3 — bulk block', () => {
  test('starts collapsed, shows the state when closed and works when opened', async ({ page }) => {
    await open(page, fourteen())
    const toggle = page.getByRole('button', { name: /^Change in bulk/ })
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await expect(page.locator('.receipt-bulk')).toHaveCount(0)
    await openReceiptItem(page, 8)
    await expect(page.getByLabel('Select item 8')).toHaveCount(0)
    await page.getByLabel('Search receipt items').fill('zz')
    await expect(toggle).toHaveText(/^.?Change in bulk$/)
    await page.getByLabel('Search receipt items').fill('')
    await openBulk(page)
    await openReceiptItem(page, 8)
    await expect(page.getByLabel('Select item 8')).toHaveCount(1)
    await expect(page.getByLabel('Bulk category')).toBeVisible()
    await page.getByLabel('Show only items in Other').check()
    await expect(page.getByText('Showing 1 of 14 items')).toBeVisible()
    await page.getByRole('button', { name: 'Select all matching' }).click()
    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await expect(toggle).toHaveText(/Change in bulk · 1 selected · filtering/)
    // O resumo é do cupom inteiro, mesmo com o filtro ligado.
    await expect(page.locator('.receipt-summary')).toContainText('14 items')
  })
})

test('200 items in Other confirm without opening any item and send every line', async ({ page }) => {
  const items = Array.from({ length: 200 }, (_, i) => ({
    description: `ZZQ ITEM ${String(i + 1).padStart(3, '0')}`, quantity: '1', unit: i % 2 ? 'KG' : 'UN', unitPrice: '4.99', suggestedProduct: null,
  }))
  const { writes } = await open(page, items)
  await page.getByLabel('Receipt store').selectOption(`s:${store.id}`)
  const confirm = page.getByRole('button', { name: 'Confirm purchase' })
  await expect(confirm).toBeEnabled()
  await confirm.click()
  await expect(page.getByText('Purchase imported from the receipt.')).toBeVisible()
  expect(writes[0].items).toHaveLength(200)
  expect(writes[0].items[1]).toMatchObject({ quantity: '1', unitPrice: '4.99' })
})

// SC-003: sem rolagem horizontal, com um item aberto, nos dois temas e idiomas.
for (const width of [360, 768, 1440]) {
  for (const theme of ['light', 'dark'] as const) {
    for (const language of ['pt', 'en'] as const) {
      test(`no horizontal scroll at ${width}px, ${theme} theme, ${language}`, async ({ page }) => {
        await open(page, fourteen(), width, { theme, language })
        expect(await noHorizontalScroll(page)).toBe(true)
        await rows(page).first().click()
        await expect(rows(page).first()).toHaveAttribute('aria-expanded', 'true')
        expect(await noHorizontalScroll(page)).toBe(true)
      })
    }
  }
}
