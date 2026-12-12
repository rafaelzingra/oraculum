import { expect, type Page } from '@playwright/test'

/**
 * Abre uma área pela navegação principal em qualquer viewport.
 * Em viewport estreita os links ficam atrás do botão "Navigation menu": o helper abre o menu
 * quando o link não está visível. Specs mobile não precisam clicar no menu antes.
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
