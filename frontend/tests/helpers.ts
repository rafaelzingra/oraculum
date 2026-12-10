import { expect, type Page } from '@playwright/test'

export async function openShopping(page: Page) {
  await page.getByRole('navigation', { name: 'Main navigation' })
    .getByRole('link', { name: 'Shopping', exact: true })
    .click()
  const heading = page.getByRole('heading', { name: 'Shopping', level: 1 })
  await expect(heading).toBeVisible()
  await expect(heading).toBeInViewport()
  expect(await page.evaluate(() => window.scrollY)).toBe(0)
}

export async function openPantry(page: Page) {
  await page.getByRole('navigation', { name: 'Main navigation' })
    .getByRole('link', { name: 'Pantry', exact: true })
    .click()
  const heading = page.getByRole('heading', { name: 'Pantry', level: 1 })
  await expect(heading).toBeVisible()
  await expect(heading).toBeInViewport()
  expect(await page.evaluate(() => window.scrollY)).toBe(0)
}
