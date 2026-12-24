import { expect, test, type Page } from '@playwright/test'
import { closeDay, noHorizontalScroll, openDay, openEvent, setupCalendar, type MockEvent, type MockSpecial } from './calendar-support'

const day = (page: Page, label: string) => page.getByRole('button', { name: new RegExp(`^${label}`) })

const december: MockSpecial[] = [
  { date: '2026-12-20', kind: 'BIRTHDAY', title: "Ana's birthday (turns 8)" },
  { date: '2026-12-25', kind: 'BIRTHDAY', title: "Bia's birthday (turns 16)" },
  { date: '2026-12-25', kind: 'HOLIDAY', title: 'Christmas Day' },
]
const party: MockEvent = {
  id: 'e1', title: 'Family dinner', allDay: false, start: '2026-12-25T20:00:00-03:00', end: '2026-12-25T22:00:00-03:00',
}

test.describe('birthdays and holidays', () => {
  test('marks the grid by type and lists the items as All day entries (US2)', async ({ page }) => {
    await setupCalendar(page, { special: { '2026-11-29': december } })
    await page.goto('/#calendar')
    await expect(day(page, '20 December 2026, 1 birthday$')).toBeVisible()
    await expect(day(page, '25 December 2026, 1 birthday, 1 holiday$')).toBeVisible()
    await expect(day(page, '20 December 2026').locator('.calendar-birthday-mark')).toHaveCount(1)
    await expect(day(page, '20 December 2026').locator('.calendar-holiday-mark')).toHaveCount(0)
    await expect(day(page, '25 December 2026').locator('.calendar-holiday-mark')).toHaveCount(1)

    await openDay(page, '20 December 2026')
    await expect(page.getByText('No events on this day.')).toHaveCount(0)
    const items = page.getByRole('dialog').getByRole('listitem')
    await expect(items).toHaveCount(1)
    await expect(items.first()).toContainText("Ana's birthday (turns 8)")
    await expect(items.first()).toContainText('All day')
    await expect(items.first().getByRole('button', { name: /^Edit note/ })).toBeVisible()

    await closeDay(page)
    await openDay(page, '16 December 2026')
    await expect(page.getByText('No events on this day.')).toBeVisible()
    expect(await noHorizontalScroll(page)).toBe(true)
  })

  test('one read per shown month, with the same range as events, and nothing is written (SC-001, SC-002)', async ({ page }) => {
    const writes: string[] = []
    page.on('request', (request) => {
      if (request.url().includes('special-dates') && request.method() !== 'GET') writes.push(request.method())
    })
    const mock = await setupCalendar(page, { special: { '2026-11-29': december } })
    await page.goto('/#calendar')
    await expect(day(page, '20 December 2026, 1 birthday$')).toBeVisible()
    await page.getByRole('button', { name: 'Next month' }).click()
    await expect(page.getByRole('heading', { name: 'January 2027', exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Previous month' }).click()
    await expect(day(page, '20 December 2026, 1 birthday$')).toBeVisible()
    await page.getByRole('button', { name: 'Next month' }).click()
    await expect(page.getByRole('heading', { name: 'January 2027', exact: true })).toBeVisible()
    expect(mock.specialRequests).toEqual([
      { from: '2026-11-29', to: '2027-01-10' }, { from: '2026-12-27', to: '2027-02-07' },
    ])
    expect(mock.specialRequests).toEqual(mock.eventRequests)
    expect(writes).toEqual([])
  })

  test('a day with an event, a bill, a birthday and a holiday shows the four marks and the panel order', async ({ page }) => {
    await setupCalendar(page, {
      special: { '2026-11-29': december }, events: { '2026-11-29': [party] },
      bills: [{ id: 'bill-1', name: 'Rent', dueDay: 25 }],
    })
    await page.goto('/#calendar')
    const christmas = day(page, '25 December 2026, 1 event, 1 bill, 1 birthday, 1 holiday$')
    await expect(christmas).toBeVisible()
    await expect(christmas.locator('.calendar-marks > span')).toHaveCount(4)
    await expect(christmas.locator('.calendar-dot')).toHaveCount(1)
    await expect(christmas.locator('.calendar-bill-mark')).toHaveCount(1)
    await expect(christmas.locator('.calendar-birthday-mark')).toHaveCount(1)
    await expect(christmas.locator('.calendar-holiday-mark')).toHaveCount(1)
    await openDay(page, '25 December 2026, 1 event, 1 bill, 1 birthday, 1 holiday$')
    const items = page.getByRole('dialog').getByRole('listitem')
    await expect(items).toHaveCount(4)
    await expect(items.nth(0)).toContainText("Bia's birthday (turns 16)")
    await expect(items.nth(1)).toContainText('Christmas Day')
    await expect(items.nth(2)).toContainText('Rent')
    await expect(items.nth(3)).toContainText('Family dinner')
  })

  test('special dates failing does not hide events and retries on its own (US2.5)', async ({ page }) => {
    let attempts = 0
    await setupCalendar(page, {
      events: { '2026-11-29': [party] },
      onSpecialDates: (route) => {
        attempts += 1
        return attempts === 1 ? route.fulfill({ status: 500, json: {} })
          : route.fulfill({ json: [{ date: '2026-12-25', kind: 'HOLIDAY', title: 'Christmas Day' }] })
      },
    })
    await page.goto('/#calendar')
    await expect(page.getByText('Could not load birthdays and holidays.')).toBeVisible()
    await expect(day(page, '25 December 2026, 1 event$')).toBeVisible()
    await page.getByRole('button', { name: 'Try again' }).click()
    await expect(page.getByText('Could not load birthdays and holidays.')).toHaveCount(0)
    await expect(day(page, '25 December 2026, 1 event, 1 holiday$')).toBeVisible()
  })

  test('events failing does not hide birthdays and holidays', async ({ page }) => {
    await setupCalendar(page, {
      special: { '2026-11-29': december },
      onEvents: (route) => route.fulfill({ status: 502, json: { code: 'CALENDAR_UNAVAILABLE' } }),
    })
    await page.goto('/#calendar')
    await expect(page.getByText('Could not load events. Try again.')).toBeVisible()
    await expect(page.getByText('Could not load birthdays and holidays.')).toHaveCount(0)
    await expect(day(page, '25 December 2026, 1 birthday, 1 holiday$')).toBeVisible()
    await openDay(page, '25 December 2026')
    await expect(page.getByRole('dialog').getByRole('listitem').filter({ hasText: 'Christmas Day' })).toBeVisible()
  })

  test('deleting an event keeps the birthday and holiday of that day (043)', async ({ page }) => {
    const mock = await setupCalendar(page, { special: { '2026-11-29': december }, events: { '2026-11-29': [party] } })
    await page.goto('/#calendar')
    await openDay(page, '25 December 2026, 1 event, 1 birthday, 1 holiday$')
    await openEvent(page, 'Family dinner')
    await page.getByRole('button', { name: 'Delete Family dinner' }).click()
    await page.getByRole('button', { name: 'Confirm delete Family dinner' }).click()
    await expect(page.getByRole('dialog').getByRole('listitem')).toHaveCount(2)
    const items = page.getByRole('dialog').getByRole('listitem')
    await expect(items).toHaveCount(2)
    await expect(items.nth(0)).toContainText("Bia's birthday (turns 16)")
    await expect(items.nth(1)).toContainText('Christmas Day')
    await expect(page.getByText('No events on this day.')).toHaveCount(0)
    expect(mock.eventDeletes).toEqual(['e1'])
    expect(mock.specialRequests).toHaveLength(1)
  })

  test('two birthdays with the same title on the same day are both listed', async ({ page }) => {
    const twins: MockSpecial[] = [
      { date: '2026-12-20', kind: 'BIRTHDAY', title: "Ana's birthday (turns 8)" },
      { date: '2026-12-20', kind: 'BIRTHDAY', title: "Ana's birthday (turns 8)" },
    ]
    await setupCalendar(page, { special: { '2026-11-29': twins } })
    await page.goto('/#calendar')
    await openDay(page, '20 December 2026, 2 birthdays$')
    await expect(page.getByRole('dialog').getByRole('listitem')).toHaveCount(2)
  })
})
