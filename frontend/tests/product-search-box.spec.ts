import { expect, test, type Page } from '@playwright/test'
import { chooseProduct, openReceiptItem, openShopping } from './helpers'

// Feature 075: caixa de busca de produto na lista de compras e no cupom.
const manyProducts = [
  { id: '10000000-0000-4000-8000-000000000001', name: 'Leite integral', category: 'dairy_eggs_deli', unit: 'litro' },
  { id: '10000000-0000-4000-8000-000000000002', name: 'Pão francês', category: 'bakery', unit: 'unidade' },
  ...Array.from({ length: 998 }, (_, index) => ({
    id: `20000000-0000-4000-8000-${String(index).padStart(12, '0')}`, name: `Produto ${String(index).padStart(4, '0')}`,
    category: 'pantry_staples', unit: 'unidade',
  })),
]
const milk = manyProducts[0]
const bread = manyProducts[1]
const itemOf = (product: typeof milk, status: 'necessary' | 'completed') => ({ ...product, id: `30000000-0000-4000-8000-00000000000${product === milk ? 1 : 2}`, productId: product.id, status, fixed: false })

async function setup(page: Page, options: { items?: ReturnType<typeof itemOf>[]; post?: 'fail' } = {}) {
  const items = options.items ?? []
  const calls = { posts: 0, patches: 0 }
  await page.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (r) => r.fulfill({ json: { id: 'user', email: 'person@example.com' } }))
  await page.route('**/families/me', (r) => r.fulfill({ json: { id: 'family', name: 'Family' } }))
  await page.route('**/families/me/members', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/products', (r) => r.fulfill({ json: manyProducts }))
  await page.route('**/families/me/shopping-list/suggestions', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list', (r) => r.fulfill({ json: items }))
  await page.route('**/families/me/shopping-list/items', async (route) => {
    if (route.request().method() !== 'POST') return route.fallback()
    calls.posts += 1
    if (options.post === 'fail') return route.fulfill({ status: 500, json: { message: 'boom' } })
    const body = route.request().postDataJSON() as { productId: string }
    const product = manyProducts.find((entry) => entry.id === body.productId)!
    return route.fulfill({ status: 201, json: { ...product, id: '30000000-0000-4000-8000-0000000000ff', productId: product.id, status: 'necessary', fixed: false } })
  })
  await page.route('**/families/me/shopping-list/items/*/status', async (route) => {
    calls.patches += 1
    return route.fulfill({ json: { ...itemOf(milk, 'necessary') } })
  })
  return calls
}

for (const width of [360, 1440]) {
  test(`finds a product among 1000 and navigates with the keyboard at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    const calls = await setup(page)
    await page.goto('/')
    await openShopping(page, 'Shopping list')
    const box = page.getByRole('combobox', { name: 'Product', exact: true })
    await expect(box).toBeEnabled()
    await box.fill('')
    await expect(page.getByRole('listbox')).toHaveCount(0)
    await box.fill('INTEGRAL')
    await expect(page.getByRole('option', { name: /Leite integral/ })).toBeVisible()
    await expect(box).toBeInViewport()
    for (const option of await page.getByRole('option').all()) expect((await option.boundingBox())!.height).toBeGreaterThanOrEqual(44)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    await box.press('Escape')
    await expect(page.getByRole('listbox')).toHaveCount(0)

    await box.fill('produto')
    await expect(page.getByRole('option')).toHaveCount(9) // 8 products + the quick-create option (088)
    await expect(page.getByText('Type more to see the others')).toBeVisible()
    await expect(page.getByRole('status').filter({ hasText: '8 results' })).toHaveCount(1)
    await box.press('ArrowDown')
    await expect(box).toHaveAttribute('aria-activedescendant', /option-1$/)
    await box.press('Enter')
    await expect(page.getByRole('region', { name: 'Needed items' }).getByRole('listitem')).toHaveCount(1)
    expect(calls.posts).toBe(1)
  })
}

test('focusing the box scrolls it into the viewport at 360px', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 400 })
  await setup(page)
  await page.goto('/')
  await openShopping(page, 'Shopping list')
  const box = page.getByRole('combobox', { name: 'Product', exact: true })
  await expect(box).toBeEnabled()
  await page.evaluate(() => { document.body.style.minHeight = '4000px'; window.scrollTo(0, 3000) })
  await expect(box).not.toBeInViewport()
  await box.focus()
  await expect(box).toBeInViewport()
})

test('shows already on the list without duplicating and puts a bought item back', async ({ page }) => {
  const calls = await setup(page, { items: [itemOf(milk, 'necessary'), itemOf(bread, 'completed')] })
  await page.goto('/')
  await openShopping(page, 'Shopping list')
  const box = page.getByRole('combobox', { name: 'Product', exact: true })
  await box.fill('leite')
  await expect(page.getByRole('option', { name: /already on the list$/ })).toBeVisible()
  await page.getByRole('option', { name: /Leite integral/ }).click()
  expect(calls.posts).toBe(0)
  expect(calls.patches).toBe(0)
  await expect(box).toHaveValue('')

  await box.fill('pao')
  await expect(page.getByRole('option', { name: /already on the list, bought/ })).toBeVisible()
  await page.getByRole('option', { name: /Pão francês/ }).click()
  await expect.poll(() => calls.patches).toBe(1)
})

// Feature 077: adicionar vale na hora; se o servidor falhar (5xx), o item fica na fila e a linha de aviso conta o envio.
test('adding shows the item at once and keeps it queued when the server fails', async ({ page }) => {
  await setup(page, { post: 'fail' })
  await page.goto('/')
  await openShopping(page, 'Shopping list')
  const box = page.getByRole('combobox', { name: 'Product', exact: true })
  await chooseProduct(box, 'leite')
  await expect(box).toHaveValue('')
  await expect(page.getByRole('region', { name: 'Needed items' }).getByRole('listitem')).toHaveCount(1)
  await expect(page.locator('#shopping-offline-notice')).toContainText('1 change to send. We will try again.')
})

test('receipt items search 1000 products with one results list at a time', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.route('**/actuator/health', (r) => r.fulfill({ json: { status: 'UP' } }))
  await page.route('**/auth/me', (r) => r.fulfill({ json: { id: 'user', email: 'person@example.com' } }))
  await page.route('**/families/me', (r) => r.fulfill({ json: { id: 'family', name: 'Family' } }))
  await page.route('**/families/me/members', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/products', (r) => r.fulfill({ json: manyProducts }))
  await page.route('**/families/me/stores', (r) => r.fulfill({ json: [{ id: '00000000-0000-4000-8000-000000000001', name: 'Market' }] }))
  await page.route('**/families/me/shopping-list/suggestions', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/shopping-list', (r) => r.fulfill({ json: [] }))
  await page.route('**/families/me/purchases', (r) => r.fulfill({ json: [] }))
  const items = Array.from({ length: 200 }, (_, index) => ({
    description: `ZZQ ITEM ${String(index + 1).padStart(3, '0')}`, quantity: '1', unit: 'UN', unitPrice: '4.99', suggestedProduct: null,
  }))
  await page.route('**/families/me/receipt-imports', (r) => r.fulfill({ json: {
    accessKey: '35261212345678000195650010000001231123456784', issueDate: '2026-12-12',
    issuerName: 'MERCADO EXEMPLO LTDA', alreadyImported: false, items,
  } }))
  await page.goto('/')
  await openShopping(page, 'Read receipt')
  await page.getByLabel('Take photo').setInputFiles('tests/fixtures/receipt-qr.png')
  await expect(page.getByTestId('receipt-line').first()).toBeVisible()
  for (const index of [0, 1, 2]) {
    await openReceiptItem(page, index + 1)
    await page.locator(`[data-line-id="${index}"]`).getByRole('checkbox', { name: 'Create new product' }).uncheck()
  }

  await openReceiptItem(page, 1)

  const first = page.getByRole('combobox', { name: 'Receipt item 1 product' })
  await first.fill('integral')
  await expect(page.getByRole('listbox')).toHaveCount(1)
  await page.getByRole('option', { name: /Leite integral/ }).click()
  await expect(first).toHaveValue('Leite integral')
  await openReceiptItem(page, 2)
  const second = page.getByRole('combobox', { name: 'Receipt item 2 product' })
  await second.fill('prod')
  await expect(page.getByRole('listbox')).toHaveCount(1)
  // Teclado: setas movem o destaque e Esc fecha sem escolher.
  await second.press('ArrowDown')
  await second.press('ArrowDown')
  await expect(second).toHaveAttribute('aria-activedescendant', /option-2$/)
  await second.press('ArrowUp')
  await expect(second).toHaveAttribute('aria-activedescendant', /option-1$/)
  await second.press('Escape')
  await expect(page.getByRole('listbox')).toHaveCount(0)
  await expect(second).toHaveValue('prod')

  // Produto criado na linha: o texto digitado cede ao nome do produto novo.
  await second.fill('prod')
  const secondLine = page.locator('[data-line-id="1"]')
  await secondLine.getByRole('button', { name: 'Create with other data' }).click()
  await page.getByLabel('New product name').fill('Pão novo')
  await page.getByLabel('New product category').selectOption('bakery')
  await page.getByLabel('New product unit').selectOption('unidade')
  await page.getByRole('button', { name: 'Create product', exact: true }).click()
  await expect(second).toHaveValue('Pão novo')

  // Produto novo do cupom aparece nas outras linhas com o selo "novo".
  await openReceiptItem(page, 3)
  const third = page.getByRole('combobox', { name: 'Receipt item 3 product' })
  await third.fill('novo')
  await expect(page.getByRole('option', { name: /Pão novo.*new$/ })).toBeVisible()
  await third.press('Escape')

  // Texto sem escolher resultado deixa o item sem produto e o erro de hoje aparece ao confirmar.
  await third.fill('zzz sem escolha')
  await page.getByLabel('Receipt store').selectOption('s:00000000-0000-4000-8000-000000000001')
  await page.getByRole('button', { name: 'Confirm purchase' }).click()
  await expect(page.getByText('Review the highlighted fields before confirming.')).toBeVisible()
  // O texto digitado e não escolhido não sobrevive ao fechamento do item (painel desmontado, Solutions 080, Divergências); só o erro persiste.
  // Feature 080: a confirmação abre o primeiro item com pendência (o 1, sem quantidade); o 3 continua com o erro.
  await openReceiptItem(page, 3)
  await expect(third).toHaveAttribute('aria-invalid', 'true')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
})
