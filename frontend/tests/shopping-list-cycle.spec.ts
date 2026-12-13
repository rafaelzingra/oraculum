import { expect, test, type Page, type Route } from '@playwright/test'
import { openShopping, withSummary } from './helpers'

test.use({ viewport: { width: 360, height: 740 } })

const productId = 'a4044342-d9f1-4291-b839-5aa9a476d103'
const itemId = 'b4044342-d9f1-4291-b839-5aa9a476d103'
const product = { id: productId, name: 'Milk', category: 'dairy_eggs_deli', unit: 'litro' }

async function authenticatedFamily(page: Page) {
  await page.route('**/actuator/health', (route) => route.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (route) => route.fulfill({ json: { id: 'user-1', email: 'person@example.com' } }))
  await page.route('**/families/me', (route) => route.fulfill({ json: { id: 'family-1', name: 'Family' } }))
  await page.route('**/families/me/members', (route) => route.fulfill({ json: [] }))
  await page.route('**/families/me/products', (route) => route.fulfill({ json: [product] }))
}

function listItem(fixed: boolean) {
  return { ...product, id: itemId, productId, status: 'necessary', fixed }
}

async function noHorizontalScroll(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
}

test('marks and unmarks an item as fixed with a badge and 44 px targets', async ({ page }) => {
  let fixed = false
  await authenticatedFamily(page)
  await page.route('**/families/me/shopping-list/suggestions', (route) => route.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list', (route) => route.fulfill({ json: [listItem(fixed)] }))
  await page.route('**/families/me/shopping-list/items/*/fixed', (route) => {
    fixed = route.request().postDataJSON().fixed
    return route.fulfill({ json: listItem(fixed) })
  })
  await page.goto('/')
  await openShopping(page)
  const needed = page.getByRole('region', { name: 'Needed items' })
  await expect(needed.getByText('Fixed', { exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'More actions for Milk' }).click()
  const mark = page.getByRole('button', { name: 'Mark as fixed Milk' })
  await expect(mark).toHaveAttribute('aria-pressed', 'false')
  const box = await mark.boundingBox()
  expect(box!.height).toBeGreaterThanOrEqual(44)
  await mark.click()
  await expect(needed.getByText('Fixed', { exact: true })).toBeVisible()
  await noHorizontalScroll(page)
  await page.getByRole('button', { name: 'More actions for Milk' }).click()
  const unmark = page.getByRole('button', { name: 'Remove fixed mark from Milk' })
  await expect(unmark).toHaveAttribute('aria-pressed', 'true')
  await unmark.click()
  await expect(needed.getByText('Fixed', { exact: true })).toHaveCount(0)
})

test('reconciles an unknown fixed result without retrying', async ({ page }) => {
  let fixed = false
  let calls = 0
  let reads = 0
  await authenticatedFamily(page)
  await page.route('**/families/me/shopping-list/suggestions', (route) => route.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list', (route) => {
    reads += 1
    return route.fulfill({ json: [listItem(fixed)] })
  })
  await page.route('**/families/me/shopping-list/items/*/fixed', (route) => {
    calls += 1
    fixed = true
    return route.fulfill({ status: 500 })
  })
  await page.goto('/')
  await openShopping(page)
  await page.getByRole('button', { name: 'More actions for Milk' }).click()
  await page.getByRole('button', { name: 'Mark as fixed Milk' }).click()
  await expect(page.getByText('Outcome unknown.')).toBeVisible()
  await expect(page.getByRole('region', { name: 'Needed items' }).getByText('Fixed', { exact: true })).toBeVisible()
  expect(calls).toBe(1)
  expect(reads).toBe(2)
})

test('keeps the item unfixed when the change is rejected', async ({ page }) => {
  await authenticatedFamily(page)
  await page.route('**/families/me/shopping-list/suggestions', (route) => route.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list', (route) => route.fulfill({ json: [listItem(false)] }))
  await page.route('**/families/me/shopping-list/items/*/fixed', (route) =>
    route.fulfill({ status: 409, json: { error: 'Item da lista não encontrado.', code: 'MUTATION_REJECTED' } }))
  await page.goto('/')
  await openShopping(page)
  await page.getByRole('button', { name: 'More actions for Milk' }).click()
  await page.getByRole('button', { name: 'Mark as fixed Milk' }).click()
  await expect(page.getByRole('region', { name: 'Needed items' }).getByText('Fixed', { exact: true })).toHaveCount(0)
  await noHorizontalScroll(page)
})

const storeId = '00000000-0000-4000-8000-000000000001'
const store = { id: storeId, name: 'Market' }

async function registerFlow(page: Page, createResponse: (route: Route) => Promise<void>) {
  let purchased = false
  let listReads = 0
  await authenticatedFamily(page)
  await page.route('**/families/me/stores', (route) => route.fulfill({ json: [store] }))
  await page.route('**/families/me/shopping-list/suggestions', (route) => route.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list', (route) => {
    listReads += 1
    return route.fulfill({ json: purchased ? [listItem(true)] : [listItem(true), { ...listItem(false), id: 'c4044342-d9f1-4291-b839-5aa9a476d103', name: 'Bread' }] })
  })
  await page.route('**/families/me/purchases', async (route) => {
    if (route.request().method() === 'GET') return route.fulfill({ json: [] })
    purchased = true
    return createResponse(route)
  })
  await page.goto('/')
  await openShopping(page)
  const needed = page.getByRole('region', { name: 'Needed items' })
  await expect(needed.getByText('Bread')).toBeVisible()
  await page.getByLabel('Purchase date').fill('2026-01-01')
  await page.getByLabel('Purchase store').selectOption(storeId)
  await page.getByLabel('Purchase product 1').selectOption(productId)
  await page.getByLabel('Quantity 1').fill('1')
  await page.getByLabel('Unit price 1').fill('2,50')
  await page.getByRole('button', { name: 'Register purchase' }).click()
  await expect(needed.getByText('Bread')).toHaveCount(0)
  await expect(needed.getByText('Milk')).toBeVisible()
  expect(listReads).toBeGreaterThanOrEqual(2)
}

test('reloads the shopping list after registering a purchase', async ({ page }) => {
  await registerFlow(page, (route) => route.fulfill({ status: 201, json: withSummary({
    id: '00000000-0000-4000-8000-000000000003', date: '2026-01-01', store,
    items: [{ product, quantity: '1.000', unitPrice: '2.50' }],
  }) }))
})

test('reloads the shopping list after an unknown purchase result', async ({ page }) => {
  await registerFlow(page, (route) => route.abort('failed'))
})

async function receiptFlow(page: Page, createResponse: (route: Route) => Promise<void>) {
  let purchased = false
  let listReads = 0
  await authenticatedFamily(page)
  await page.route('**/families/me/stores', (route) => route.fulfill({ json: [store] }))
  await page.route('**/families/me/shopping-list/suggestions', (route) => route.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list', (route) => {
    listReads += 1
    return route.fulfill({ json: purchased ? [listItem(true)] : [listItem(true), { ...listItem(false), id: 'c4044342-d9f1-4291-b839-5aa9a476d103', name: 'Bread' }] })
  })
  await page.route('**/families/me/receipt-imports', (route) => route.fulfill({ json: {
    accessKey: '35261212345678000195650010000001231123456784', issueDate: '2026-12-12',
    issuerName: 'MERCADO EXEMPLO LTDA', alreadyImported: false,
    items: [{ description: 'LEITE UHT INTEGRAL 1L', quantity: '1', unit: 'L', unitPrice: '4.99', suggestedProduct: product }],
  } }))
  await page.route('**/families/me/purchases', async (route) => {
    if (route.request().method() === 'GET') return route.fulfill({ json: [] })
    purchased = true
    return createResponse(route)
  })
  await page.goto('/')
  await openShopping(page)
  const needed = page.getByRole('region', { name: 'Needed items' })
  await expect(needed.getByText('Bread')).toBeVisible()
  await page.getByLabel('Take photo').setInputFiles('tests/fixtures/receipt-qr.png')
  await expect(page.getByTestId('receipt-line')).toHaveCount(1)
  await page.getByLabel('Receipt store').selectOption(`s:${storeId}`)
  const before = listReads
  await page.getByRole('button', { name: 'Confirm purchase' }).click()
  await expect(needed.getByText('Bread')).toHaveCount(0)
  await expect(needed.getByText('Milk')).toBeVisible()
  expect(listReads).toBeGreaterThan(before)
}

test('reloads the shopping list after importing a receipt', async ({ page }) => {
  await receiptFlow(page, (route) => route.fulfill({ status: 201, json: withSummary({
    id: '00000000-0000-4000-8000-000000000004', date: '2026-12-12', store,
    items: [{ product, quantity: '1.000', unitPrice: '4.99' }],
  }) }))
})

test('reloads the shopping list after an unknown receipt result', async ({ page }) => {
  await receiptFlow(page, (route) => route.abort('failed'))
})

const breadId = 'c4044342-d9f1-4291-b839-5aa9a476d103'
const bread = { id: breadId, productId: 'd4044342-d9f1-4291-b839-5aa9a476d103', name: 'Bread', category: 'bakery',
  unit: 'unidade', status: 'completed', fixed: false }

test('finishes shopping without a purchase after confirming, keeping only fixed items', async ({ page }) => {
  let finishes = 0
  await authenticatedFamily(page)
  await page.route('**/families/me/shopping-list/suggestions', (route) => route.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list', (route) =>
    route.fulfill({ json: finishes > 0 ? [listItem(true)] : [{ ...listItem(true), status: 'completed' }, bread] }))
  await page.route('**/families/me/shopping-list/finish', (route) => {
    finishes += 1
    return route.fulfill({ json: [listItem(true)] })
  })
  await page.goto('/')
  await openShopping(page)
  await expect(page.getByText('Bread')).toBeVisible()
  const finish = page.getByRole('button', { name: 'Finish shopping' })
  expect((await finish.boundingBox())!.height).toBeGreaterThanOrEqual(44)

  await finish.click()
  await expect(page.getByText('Finish shopping? Items not marked as fixed leave the list')).toBeVisible()
  await page.getByRole('button', { name: 'Keep shopping' }).click()
  expect(finishes).toBe(0)
  await expect(page.getByText('Bread')).toBeVisible()

  await page.getByRole('button', { name: 'Finish shopping' }).click()
  const confirm = page.getByRole('button', { name: 'Finish', exact: true })
  expect((await confirm.boundingBox())!.height).toBeGreaterThanOrEqual(44)
  await noHorizontalScroll(page)
  await confirm.click()
  await expect(page.getByText('Shopping finished. Fixed items are needed again.')).toBeVisible()
  await expect(page.getByText('Bread')).toHaveCount(0)
  const needed = page.getByRole('region', { name: 'Needed items' })
  await expect(needed.getByText('Milk')).toBeVisible()
  await expect(needed.getByText('Fixed', { exact: true })).toBeVisible()
  expect(finishes).toBe(1)
})

test('reconciles an unknown finish result without retrying', async ({ page }) => {
  let finished = false
  let calls = 0
  let reads = 0
  await authenticatedFamily(page)
  await page.route('**/families/me/shopping-list/suggestions', (route) => route.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list', (route) => {
    reads += 1
    return route.fulfill({ json: finished ? [listItem(true)] : [listItem(true), bread] })
  })
  await page.route('**/families/me/shopping-list/finish', (route) => {
    calls += 1
    finished = true
    return route.fulfill({ status: 500 })
  })
  await page.goto('/')
  await openShopping(page)
  await page.getByRole('button', { name: 'Finish shopping' }).click()
  await page.getByRole('button', { name: 'Finish', exact: true }).click()
  await expect(page.getByText('Outcome unknown.')).toBeVisible()
  await expect(page.getByText('Bread')).toHaveCount(0)
  expect(calls).toBe(1)
  expect(reads).toBe(2)
})

test('keeps the list when finishing is rejected and hides the button on an empty list', async ({ page }) => {
  let empty = false
  await authenticatedFamily(page)
  await page.route('**/families/me/shopping-list/suggestions', (route) => route.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list', (route) => route.fulfill({ json: empty ? [] : [listItem(false)] }))
  await page.route('**/families/me/shopping-list/finish', (route) =>
    route.fulfill({ status: 409, json: { error: 'Família não encontrada.', code: 'MUTATION_REJECTED' } }))
  await page.goto('/')
  await openShopping(page)
  await page.getByRole('button', { name: 'Finish shopping' }).click()
  await page.getByRole('button', { name: 'Finish', exact: true }).click()
  await expect(page.getByText('Família não encontrada.')).toBeVisible()
  await expect(page.getByRole('region', { name: 'Needed items' }).getByText('Milk')).toBeVisible()

  empty = true
  await page.reload()
  await openShopping(page)
  await expect(page.getByText('No shopping list items yet.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Finish shopping' })).toHaveCount(0)
})
