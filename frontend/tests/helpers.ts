import { expect, type Page } from '@playwright/test'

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

export async function openShopping(page: Page) {
  await openSection(page, 'Shopping')
}

export async function openPantry(page: Page) {
  await openSection(page, 'Pantry')
}

export async function openMarkets(page: Page) {
  await openSection(page, 'Markets')
}

type MockItem = { quantity: string; unitPrice: string }

/**
 * Acrescenta a uma compra simulada o {@code itemCount} e o {@code total} que o backend deriva dos itens
 * (Feature 020): cada item arredondado a centavos (meio para cima) antes da soma. Valores fora do formato de
 * transporte não entram na soma: o teste que os usa verifica a rejeição da resposta.
 */
export function withSummary<T extends { items: MockItem[] }>(purchase: T): T & { itemCount: number; total: string } {
  const scaled = (value: string, scale: number) => {
    const [whole, fraction = ''] = value.split('.')
    return BigInt(whole + fraction.padEnd(scale, '0'))
  }
  let cents = 0n
  for (const item of purchase.items) {
    if (!/^[0-9]+(\.[0-9]{1,3})?$/.test(item.quantity) || !/^[0-9]+(\.[0-9]{1,2})?$/.test(item.unitPrice)) continue
    cents += (scaled(item.quantity, 3) * scaled(item.unitPrice, 2) + 500n) / 1000n
  }
  const total = `${cents / 100n}.${(cents % 100n).toString().padStart(2, '0')}`
  return { ...purchase, itemCount: purchase.items.length, total }
}

export async function openRecipes(page: Page) {
  await openSection(page, 'Recipes')
}

export async function openCalendar(page: Page) {
  await openSection(page, 'Calendar')
}
