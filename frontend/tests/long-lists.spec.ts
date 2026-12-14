import { expect, test, type Page } from '@playwright/test'
import { openShopping } from './helpers'
import { clampPage, matchesQuery, PAGE_SIZE, pageCountOf, slicePage } from '../src/pagination'
import { disambiguate, productLabel, purchaseLabel } from '../src/labels'

test('pagination helpers clamp and slice pages', () => {
  expect(PAGE_SIZE).toBe(20)
  expect(pageCountOf(0)).toBe(1)
  expect(pageCountOf(20)).toBe(1)
  expect(pageCountOf(21)).toBe(2)
  expect(clampPage(0, 50)).toBe(1)
  expect(clampPage(9, 50)).toBe(3)
  expect(clampPage(2, 0)).toBe(1)
  const items = Array.from({ length: 45 }, (_, index) => index)
  expect(slicePage(items, 1)).toHaveLength(20)
  expect(slicePage(items, 3)).toEqual([40, 41, 42, 43, 44])
  expect(slicePage(items, 9)).toEqual([40, 41, 42, 43, 44])
  expect(slicePage([], 1)).toEqual([])
})

test('matchesQuery ignores accents, case and surrounding spaces', () => {
  expect(matchesQuery('Pão Francês', 'pao')).toBe(true)
  expect(matchesQuery('Pão Francês', ' FRANCES ')).toBe(true)
  expect(matchesQuery('Arroz', '')).toBe(true)
  expect(matchesQuery('Arroz', 'feijao')).toBe(false)
})

test('labels never include IDs', () => {
  const product = { id: 'p-1', name: 'Arroz', category: 'GRAINS', unit: 'kg' } as never
  expect(productLabel(product)).not.toContain('p-1')
  expect(productLabel(product)).toContain('Arroz')
  const purchase = { id: 'x', date: '2026-01-02', store: { id: 's', name: 'Mercado' }, total: '10.50' } as never
  expect(purchaseLabel(purchase)).toBe('2026-01-02 — Mercado — R$ 10,50')
  const stores = [{ id: 'a', name: 'Loja' }, { id: 'b', name: 'Loja' }, { id: 'c', name: 'Outra' }]
  expect(disambiguate(stores, stores[0])).toBe('Loja (1 de 2)')
  expect(disambiguate(stores, stores[1])).toBe('Loja (2 de 2)')
  expect(disambiguate(stores, stores[2])).toBe('Outra')
})

// ---- Cupom grande (T003, T004) ----

const qrImage = 'tests/fixtures/receipt-qr.png'
const marketStore = { id: '00000000-0000-4000-8000-000000000001', name: 'Market' }

type ReceiptItem = { description: string; quantity: string; unit: string; unitPrice: string; suggestedProduct: null }

function receiptItem(description: string): ReceiptItem {
  return { description, quantity: '1', unit: 'UN', unitPrice: '4.99', suggestedProduct: null }
}

const bigReceipt = () => Array.from({ length: 200 }, (_, index) => receiptItem(`ZZQ ITEM ${String(index + 1).padStart(3, '0')}`))

async function openReceipt(page: Page, items: ReceiptItem[]) {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (r) => r.fulfill({ json: { id: 'user', email: 'person@example.com' } }))
  await page.route('**/families/me', (r) => r.fulfill({ json: { id: 'family', name: 'Family' } }))
  await page.route('**/families/me/members', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/products', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/stores', (r) => r.fulfill({ json: [marketStore] }))
  await page.route('**/families/me/shopping-list/suggestions', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/receipt-imports', (r) => r.fulfill({ json: {
    accessKey: '35261212345678000195650010000001231123456784', issueDate: '2026-12-12',
    issuerName: 'MERCADO EXEMPLO LTDA', alreadyImported: false, items,
  } }))
  await page.route('**/families/me/purchases', (r) => r.fulfill({ json: [] }))
  await page.goto('/')
  await openShopping(page, 'Read receipt')
  await page.getByLabel('Take photo').setInputFiles(qrImage)
  await expect(page.getByTestId('receipt-line').first()).toBeVisible()
  await page.getByLabel('Receipt store').selectOption(`s:${marketStore.id}`)
}

async function expectNoHorizontalScroll(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
}

test.describe('US1 — receipt with 200 items', () => {
  test('shows 20 lines per page and keeps typed values across pages', async ({ page }) => {
    await openReceipt(page, bigReceipt())
    await expect(page.getByTestId('receipt-line')).toHaveCount(20)
    await expect(page.getByRole('status').filter({ hasText: 'Page 1 of 10' })).toBeVisible()
    await expect(page.getByText('200 items', { exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Previous page' })).toBeDisabled()
    await page.getByLabel('Receipt item 1 quantity').fill('7')
    await page.getByRole('button', { name: 'Next page' }).click()
    await expect(page.getByText('Page 2 of 10')).toBeVisible()
    await expect(page.getByLabel('Receipt item 21 quantity')).toBeVisible()
    await expect(page.getByLabel('Receipt item 1 quantity')).toHaveCount(0)
    await page.getByRole('button', { name: 'Previous page' }).click()
    await expect(page.getByLabel('Receipt item 1 quantity')).toHaveValue('7')
    await expectNoHorizontalScroll(page)
  })

  test('search combined with Other filter and global bulk selection', async ({ page }) => {
    await openReceipt(page, bigReceipt())
    await page.getByRole('button', { name: 'Next page' }).click()
    await page.getByLabel('Search receipt items').fill('zzq item 1')
    await expect(page.getByText('Page 1 of 5')).toBeVisible()
    await expect(page.getByText('Showing 100 of 200 items')).toBeVisible()
    await page.getByRole('button', { name: 'Select all matching' }).click()
    await expect(page.getByText('100 selected', { exact: true })).toBeVisible()
    await page.getByLabel('Bulk category').selectOption('beverages')
    await page.getByRole('button', { name: 'Apply to 100 selected items' }).click()
    await page.getByLabel('Search receipt items').fill('')
    await page.getByLabel('Show only items in Other').check()
    await expect(page.getByText('Showing 100 of 200 items')).toBeVisible()
    await page.getByLabel('Search receipt items').fill('zzq item 099')
    await expect(page.getByTestId('receipt-line')).toHaveCount(1)
    await page.getByLabel('Search receipt items').fill('nothing here')
    await expect(page.getByText('No items match.')).toBeVisible()
    await expect(page.getByRole('navigation', { name: 'Pagination' })).toHaveCount(0)
  })

  test('confirming with an invalid item on another page opens its page and focuses the field', async ({ page }) => {
    await openReceipt(page, bigReceipt())
    for (let step = 0; step < 6; step++) await page.getByRole('button', { name: 'Next page' }).click()
    await page.getByLabel('Receipt item 121 quantity').fill('')
    await page.getByLabel('Search receipt items').fill('zzq item 05')
    await page.getByRole('button', { name: 'Confirm purchase' }).click()
    await expect(page.getByText('Review the highlighted fields before confirming.')).toBeVisible()
    await expect(page.getByText('Page 7 of 10')).toBeVisible()
    await expect(page.getByLabel('Search receipt items')).toHaveValue('')
    await expect(page.getByLabel('Receipt item 121 quantity')).toBeFocused()
  })
})

test.describe('US1 — grouped new product across pages', () => {
  test('group with lines on different pages is matched as a whole and errors open the first line', async ({ page }) => {
    const items = bigReceipt()
    items[0] = receiptItem('ZZQ GRUPO')
    items[150] = receiptItem('ZZQ GRUPO')
    await openReceipt(page, items)
    await page.getByLabel('Receipt item 1 name for new product').fill('')
    await page.getByLabel('Search receipt items').fill('zzq grupo')
    await expect(page.getByTestId('receipt-line')).toHaveCount(2)
    await page.getByRole('button', { name: 'Select all matching' }).click()
    await expect(page.getByText('1 selected', { exact: true })).toBeVisible()
    await page.getByLabel('Search receipt items').fill('')
    for (let step = 0; step < 7; step++) await page.getByRole('button', { name: 'Next page' }).click()
    await expect(page.getByText('Same new product as item 1')).toBeVisible()
    await page.getByRole('button', { name: 'Confirm purchase' }).click()
    await expect(page.getByText('Page 1 of 10')).toBeVisible()
    await expect(page.getByLabel('Receipt item 1 name for new product')).toBeFocused()
  })
})
