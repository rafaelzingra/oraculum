import { expect, test } from '@playwright/test'
import { connected, noHorizontalScroll, openBills, setupCalendar } from './calendar-support'

test.describe('lighter calendar page (057)', () => {
  test('upcoming items are lines inside the month card and the connection card is a footer note', async ({ page }) => {
    await setupCalendar(page, {
      events: { '2026-11-29': [{ id: 'e1', title: 'Dentist', allDay: true, start: '2026-12-15', end: '2026-12-16', description: '', done: false }] },
    })
    await page.goto('/#calendar')
    const upcoming = page.getByRole('region', { name: 'Coming up' })
    await expect(upcoming.getByRole('listitem').filter({ hasText: 'Dentist' })).toHaveCount(1)
    expect(await upcoming.evaluate((node) => !!node.closest('.calendar-month, .panel'))).toBe(true)
    await expect(page.getByRole('heading', { name: 'Connection' })).toHaveCount(0)
    await expect(page.getByRole('contentinfo').or(page.locator('.calendar-footer'))).toContainText('Oraculum calendar · connected by person@example.com')
    await expect(page.getByRole('alert')).toHaveCount(0)
    expect(await noHorizontalScroll(page)).toBe(true)
  })

  test('bills start collapsed and expand on tap', async ({ page }) => {
    await setupCalendar(page, { bills: [{ id: 'b1', name: 'Rent', dueDay: 5 }] })
    await page.goto('/#calendar')
    const section = page.getByRole('region', { name: 'Bills' })
    await expect(section.getByRole('button', { name: 'Bills (1)' })).toHaveAttribute('aria-expanded', 'false')
    await expect(section.getByText('Rent')).toBeHidden()
    await openBills(page)
    await expect(section.getByText('Rent')).toBeVisible()
  })

  test('disconnect is a link in the footer and returns to the invitation', async ({ page }) => {
    const mock = await setupCalendar(page)
    await page.goto('/#calendar')
    await page.locator('.calendar-footer').getByRole('button', { name: 'Disconnect' }).click()
    await expect(page.getByRole('button', { name: 'Connect Google Calendar' })).toBeVisible()
    expect(mock.deletes).toBe(1)
  })

  test('connection alerts only appear when they exist', async ({ page }) => {
    await setupCalendar(page, { status: { ...connected, notShared: ['ana@example.com'] } })
    await page.goto('/#calendar')
    await expect(page.getByText('Not shared yet: ana@example.com')).toBeVisible()
  })
})
