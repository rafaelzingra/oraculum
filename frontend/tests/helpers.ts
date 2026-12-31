import { expect, type Locator, type Page } from '@playwright/test'

/**
 * Abre uma área pela navegação principal em qualquer viewport.
 * Até 720 px os links ficam na barra inferior (Feature 021); acima, na sidebar. O botão "Navigation menu"
 * só é usado se o link não estiver visível, o que hoje não acontece em nenhuma largura.
 */
async function openSection(page: Page, name: string) {
  const menu = page.getByRole('button', { name: 'Navigation menu' })
  const link = page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name, exact: true })
  await expect(link.or(menu).first()).toBeVisible()
  if (!await link.isVisible()) await menu.click()
  await link.click()
  const heading = page.getByRole('heading', { name, level: 1 })
  await expect(heading).toBeVisible()
  await expect(heading).toBeInViewport()
  expect(await page.evaluate(() => window.scrollY)).toBe(0)
}

export type ShoppingTile = 'Shopping list' | 'Read receipt' | 'Manual purchase' | 'Purchase history'

/** Abre Shopping (menu em grade, Feature 038) e, se pedido, a seção escolhida pelo quadradinho. */
/** Feature 069: o catálogo de produtos é a aba Produtos de Configurações. */
export async function openProducts(page: Page) {
  await openSection(page, 'Settings')
  await page.getByRole('tab', { name: 'Products', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Products', level: 2 })).toBeVisible()
}

export async function openShopping(page: Page, tile?: ShoppingTile) {
  await openSection(page, 'Shopping')
  if (tile) await goToShoppingTile(page, tile)
}

/**
 * Volta ao menu de Shopping e abre a seção pelo quadradinho. Logo depois de abrir uma seção o menu ainda aparece por
 * um instante; por isso a sequência se repete até o quadradinho ser clicado, em vez de decidir uma vez só.
 */
export async function goToShoppingTile(page: Page, tile: ShoppingTile) {
  const menu = page.getByRole('navigation', { name: 'Shopping sections' })
  const back = page.getByRole('link', { name: 'Back to Shopping' })
  await expect(async () => {
    await expect(menu.or(back)).toBeVisible({ timeout: 1000 })
    if (await back.isVisible()) await back.click({ timeout: 1000 })
    await menu.getByRole('link', { name: tile }).click({ timeout: 1000 })
  }).toPass()
}

/** Abre o painel de ações de um cartão da grade (Feature 042); se já estiver aberto, não faz nada. */
export async function openProductCard(page: Page, label: string | RegExp) {
  const card = page.getByRole('button', { name: label, exact: typeof label === 'string' })
  if (await card.getAttribute('aria-expanded') !== 'true') await card.click()
  await expect(page.getByRole('dialog')).toBeVisible()
}

export async function openPantry(page: Page) {
  await openSection(page, 'Pantry')
}

export async function openMarkets(page: Page) {
  await openSection(page, 'Settings')
  await page.getByRole('tab', { name: 'Markets' }).click()
  await expect(page.getByRole('heading', { name: 'Markets', level: 2 })).toBeVisible()
}

type MockItem = { quantity: string; unitPrice: string }

/**
 * Acrescenta a uma compra simulada o {@code itemCount} e o {@code total} que o backend deriva dos itens
 * (Feature 020): cada item arredondado a centavos (meio para cima) antes da soma. Valores fora do formato de
 * transporte não entram na soma: o teste que os usa verifica a rejeição da resposta.
 */
export function withSummary<T extends { items: MockItem[]; receiptTotal?: string | null }>(
  purchase: T,
): T & { itemCount: number; total: string; receiptTotal: string | null; undetailed: string } {
  const scaled = (value: string, scale: number) => {
    const [whole, fraction = ''] = value.split('.')
    return BigInt(whole + fraction.padEnd(scale, '0'))
  }
  const money = (cents: bigint) => {
    const abs = cents < 0n ? -cents : cents
    return `${cents < 0n ? '-' : ''}${abs / 100n}.${(abs % 100n).toString().padStart(2, '0')}`
  }
  let cents = 0n
  for (const item of purchase.items) {
    if (!/^[0-9]+(\.[0-9]{1,3})?$/.test(item.quantity) || !/^[0-9]+(\.[0-9]{1,2})?$/.test(item.unitPrice)) continue
    cents += (scaled(item.quantity, 3) * scaled(item.unitPrice, 2) + 500n) / 1000n
  }
  // Feature 089: com o total da nota, ele vale como total da compra e a diferença para os itens é o "sem detalhe".
  const receiptTotal = purchase.receiptTotal ?? null
  const total = receiptTotal ?? money(cents)
  const undetailed = receiptTotal === null ? '0.00' : money(scaled(receiptTotal, 2) - cents)
  return { ...purchase, itemCount: purchase.items.length, total, receiptTotal, undetailed }
}

export async function openRecipes(page: Page) {
  await openSection(page, 'Recipes')
}

export async function openCalendar(page: Page) {
  await openSection(page, 'Calendar')
}

/** Abre o formulário de produto pelo botão "Add product" (Feature 038), se ainda estiver fechado. */
export async function openProductForm(page: Page) {
  const toggle = page.getByRole('button', { name: 'Add product' })
  if (await toggle.getAttribute('aria-expanded') !== 'true') await toggle.click()
}

/** Feature 075: digita no `ProductSearchBox` e toca no resultado (`category` e `nth` desempatam nomes iguais). */
export async function chooseProduct(box: Locator, name: string, category?: string, nth = 0) {
  await box.click()
  await box.fill(name)
  const options = box.page().getByRole('option').filter({ hasText: name })
  await (category ? options.filter({ hasText: category }) : options).nth(nth).click()
}

/** Feature 080: a revisão do cupom mostra um item aberto por vez; abre o item `n` (1 a N, número do cupom) se ainda estiver fechado. */
export async function openReceiptItem(page: Page, n: number) {
  const row = page.locator(`[data-line-id="${n - 1}"] .receipt-row`)
  if ((await row.getAttribute('aria-expanded')) !== 'true') await row.click()
}

/** Campo do item `n` ("quantity", "unit price", "product"...), com o item aberto. */
export async function itemField(page: Page, n: number, field: string) {
  await openReceiptItem(page, n)
  return page.getByLabel(`Receipt item ${n} ${field}`)
}

/** Feature 080: o bloco "Mudar em lote" começa recolhido; abre se ainda estiver fechado. */
export async function openBulk(page: Page) {
  const toggle = page.getByRole('button', { name: /^Change in bulk/ })
  if ((await toggle.getAttribute('aria-expanded')) !== 'true') await toggle.click()
}
