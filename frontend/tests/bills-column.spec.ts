import { expect, test, type Page } from '@playwright/test'
import { openBills, setupCalendar } from './calendar-support'

const upcoming = (page: Page) => page.getByRole('region', { name: 'Coming up' })
const billsRegion = (page: Page) => page.getByRole('region', { name: 'Bills' })
const month = (page: Page) => page.locator('.calendar-month')
const box = async (locator: ReturnType<Page['locator']>) => {
  const b = await locator.boundingBox()
  if (!b) throw new Error('sem caixa')
  return b
}
const many = Array.from({ length: 12 }, (_, i) => ({ id: `b${i}`, name: `Bill ${i}`, dueDay: i + 1 }))
const paged = Array.from({ length: 25 }, (_, i) => ({ id: `p${i}`, name: `Paged ${i}`, dueDay: (i % 28) + 1 }))
const longName = 'Supercalifragilisticexpialidocious'.repeat(3)
const noOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)

test.describe('bills below upcoming', () => {
  test('1440 px: contas na coluna do Vem aí, sem vão e sem alterar o mês', async ({ page }) => {
    await setupCalendar(page, { bills: many })
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/#calendar')
    await expect(upcoming(page)).toBeVisible()
    await expect(billsRegion(page)).toBeVisible()
    const up = await box(upcoming(page))
    const bills = await box(billsRegion(page))
    expect(Math.abs(up.width - bills.width)).toBeLessThanOrEqual(1)
    expect(Math.abs(up.x - bills.x)).toBeLessThanOrEqual(1)
    const gap = bills.y - (up.y + up.height)
    expect(gap).toBeGreaterThan(0)
    expect(gap).toBeLessThanOrEqual(16)
    const closed = await box(month(page))
    await openBills(page)
    const open = await box(month(page))
    expect(Math.abs(open.height - closed.height)).toBeLessThanOrEqual(1)
    expect(Math.abs(open.width - closed.width)).toBeLessThanOrEqual(1)
    expect(await noOverflow(page)).toBe(true)
  })

  for (const width of [1099, 360]) {
    test(`${width} px: ordem mês, Vem aí, contas`, async ({ page }) => {
      await setupCalendar(page, { bills: many })
      await page.setViewportSize({ width, height: 900 })
      await page.goto('/#calendar')
      await expect(upcoming(page)).toBeVisible()
      const m = await box(month(page))
      const up = await box(upcoming(page))
      const bills = await box(billsRegion(page))
      expect(up.y).toBeGreaterThanOrEqual(m.y + m.height - 1)
      expect(bills.y).toBeGreaterThanOrEqual(up.y + up.height - 1)
      expect(await noOverflow(page)).toBe(true)
    })
  }

  for (const scale of ['100%', '130%']) {
    test(`1100 px (${scale}): nome comprido, confirmação e paginação sem rolagem lateral`, async ({ page }) => {
      await setupCalendar(page, { bills: [{ id: 'long', name: longName, dueDay: 5 }, ...paged] })
      await page.setViewportSize({ width: 1100, height: 900 })
      await page.goto('/#calendar')
      await page.evaluate((size) => { document.documentElement.style.fontSize = size }, scale)
      await openBills(page)
      await billsRegion(page).getByRole('button', { name: `Delete ${longName}` }).click()
      await expect(billsRegion(page).getByRole('button', { name: `Confirm delete ${longName}` })).toBeVisible()
      const pagination = billsRegion(page).getByRole('navigation', { name: 'Pagination' })
      await expect(pagination).toBeVisible()
      const fits = await page.evaluate(() => {
        const side = document.querySelector('.calendar-side') as HTMLElement
        return [document.documentElement, side, ...Array.from(side.querySelectorAll('section, nav.pagination'))]
          .every((el) => el.scrollWidth <= el.clientWidth + 1)
      })
      expect(fits).toBe(true)
      expect(await noOverflow(page)).toBe(true)
    })
  }
})
