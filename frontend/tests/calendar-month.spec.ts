import { expect, test, type Page } from '@playwright/test'
import { closeDay, dayDialog, noHorizontalScroll, openDay, setupCalendar, type MockEvent } from './calendar-support'

const timed = (id: string, title: string, start: string, end: string): MockEvent =>
  ({ id, title, allDay: false, start, end, description: '', done: false })
const allDay = (id: string, title: string, start: string, end: string): MockEvent =>
  ({ id, title, allDay: true, start, end, description: '', done: false })

const december: MockEvent[] = [
  timed('e1', 'Dentist', '2026-12-15T10:00:00-03:00', '2026-12-15T11:00:00-03:00'),
  allDay('e2', 'Trip', '2026-12-20', '2026-12-23'),
  timed('e3', 'Breakfast', '2026-12-20T08:00:00-03:00', '2026-12-20T09:00:00-03:00'),
  timed('e4', 'Party', '2026-12-24T22:00:00-03:00', '2026-12-25T02:00:00-03:00'),
]

const day = (page: Page, label: string) => page.getByRole('button', { name: new RegExp(`^${label}`) })

test.describe('month and day', () => {
  test('shows the month with today highlighted and marks on days with events', async ({ page }) => {
    const mock = await setupCalendar(page, { events: { '2026-11-29': december } })
    await page.goto('/#calendar')
    await expect(page.getByRole('heading', { name: 'December 2026', exact: true })).toBeVisible()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(day(page, '13 December 2026')).toHaveClass(/calendar-day--today/)
    await expect(day(page, '13 December 2026')).toHaveAttribute('aria-pressed', 'true')
    await expect(day(page, '15 December 2026, 1 event')).toBeVisible()
    await expect(day(page, '20 December 2026, 2 events')).toBeVisible()
    await expect(day(page, '16 December 2026$')).toBeVisible()
    await openDay(page, '13 December 2026')
    await expect(dayDialog(page).getByRole('heading', { name: '13 December 2026', exact: true })).toBeVisible()
    await expect(page.getByText('No events on this day.')).toBeVisible()
    expect(mock.eventRequests).toEqual([{ from: '2026-11-29', to: '2027-01-10' }])
    expect(await noHorizontalScroll(page)).toBe(true)
  })

  test('the day panel lists events with time or All day, all day first', async ({ page }) => {
    await setupCalendar(page, { events: { '2026-11-29': december } })
    await page.goto('/#calendar')
    await openDay(page, '15 December 2026')
    const events = dayDialog(page).getByRole('listitem')
    await expect(events).toHaveCount(1)
    await expect(events.first()).toContainText('Dentist')
    await expect(events.first()).toContainText('10:00 - 11:00')
    await closeDay(page)
    await openDay(page, '20 December 2026')
    await expect(dayDialog(page).getByRole('listitem')).toHaveCount(2)
    await expect(dayDialog(page).getByRole('listitem').nth(0)).toContainText('Trip')
    await expect(dayDialog(page).getByRole('listitem').nth(0)).toContainText('All day')
    await expect(dayDialog(page).getByRole('listitem').nth(1)).toContainText('Breakfast')
  })

  test('multi-day and past-midnight events appear on every day they occupy', async ({ page }) => {
    await setupCalendar(page, { events: { '2026-11-29': december } })
    await page.goto('/#calendar')
    for (const label of ['20 December 2026', '21 December 2026', '22 December 2026']) {
      await openDay(page, label)
      await expect(dayDialog(page).getByRole('listitem').filter({ hasText: 'Trip' })).toHaveCount(1)
      await closeDay(page)
    }
    await openDay(page, '23 December 2026')
    await expect(page.getByText('No events on this day.')).toBeVisible()
    await closeDay(page)
    for (const label of ['24 December 2026', '25 December 2026']) {
      await openDay(page, label)
      await expect(dayDialog(page).getByRole('listitem').filter({ hasText: 'Party' })).toHaveCount(1)
      await closeDay(page)
    }
  })

  test('reloads the displayed month when the user comes back to the app', async ({ page }) => {
    const moved = timed('m1', 'Moved from Google', '2026-12-13T18:00:00-03:00', '2026-12-13T19:00:00-03:00')
    const mock = await setupCalendar(page, {
      onEvents: (route, count) => route.fulfill({ json: count === 1 ? [] : [moved] }),
    })
    await page.goto('/#calendar')
    await openDay(page, '13 December 2026')
    await expect(page.getByText('No events on this day.')).toBeVisible()
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
    await expect(dayDialog(page).getByRole('listitem')).toContainText('Moved from Google')
    expect(mock.eventRequests).toEqual([
      { from: '2026-11-29', to: '2027-01-10' }, { from: '2026-11-29', to: '2027-01-10' },
    ])
  })

  test('navigates months and loads each displayed month once', async ({ page }) => {
    const mock = await setupCalendar(page, {
      events: { '2026-11-29': december,
        '2026-12-27': [timed('j1', 'Gym', '2027-01-05T07:00:00-03:00', '2027-01-05T08:00:00-03:00')] },
    })
    await page.goto('/#calendar')
    await expect(page.getByRole('heading', { name: 'December 2026', exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Next month' }).click()
    await expect(page.getByRole('heading', { name: 'January 2027', exact: true })).toBeVisible()
    await openDay(page, '5 January 2027')
    await expect(dayDialog(page).getByRole('listitem')).toContainText('Gym')
    await closeDay(page)
    await page.getByRole('button', { name: 'Previous month' }).click()
    await expect(page.getByRole('heading', { name: 'December 2026', exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Next month' }).click()
    await page.getByRole('button', { name: 'Today' }).click()
    await expect(page.getByRole('heading', { name: 'December 2026', exact: true })).toBeVisible()
    await expect(day(page, '13 December 2026')).toHaveAttribute('aria-pressed', 'true')
    expect(mock.eventRequests).toEqual([
      { from: '2026-11-29', to: '2027-01-10' },
      { from: '2026-12-27', to: '2027-02-07' },
    ])
  })

  test('shows the error with Try again and keeps the displayed month', async ({ page }) => {
    const mock = await setupCalendar(page, {
      onEvents: (route, count) => count === 1
        ? route.fulfill({ status: 502, json: { error: 'x', code: 'CALENDAR_UNAVAILABLE' } })
        : route.fulfill({ json: december }),
    })
    await page.goto('/#calendar')
    await expect(page.getByText('Could not load events. Try again.')).toBeVisible()
    await expect(page.getByRole('heading', { name: 'December 2026', exact: true })).toBeVisible()
    await expect(page.getByText('No events on this day.')).toHaveCount(0)
    await page.getByRole('button', { name: 'Try again' }).click()
    await expect(page.getByText('Could not load events. Try again.')).toHaveCount(0)
    await expect(day(page, '15 December 2026, 1 event')).toBeVisible()
    expect(mock.eventRequests).toHaveLength(2)
  })

  test('revoked access on events shows Reconnect Google Calendar', async ({ page }) => {
    await setupCalendar(page, {
      onEvents: (route) => route.fulfill({ status: 409, json: { error: 'x', code: 'CALENDAR_RECONNECT_REQUIRED' } }),
    })
    await page.goto('/#calendar')
    await expect(page.getByText('Reconnect Google Calendar to see and add events.')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Reconnect', exact: true })).toBeVisible()
  })

  test('on a phone the grid has no horizontal scroll and 44 px targets', async ({ page }) => {
    await setupCalendar(page, { events: { '2026-11-29': december } })
    await page.goto('/#calendar')
    await expect(page.getByRole('heading', { name: 'December 2026', exact: true })).toBeVisible()
    const targets = page.locator('.calendar-day, .calendar-toolbar .button')
    const count = await targets.count()
    expect(count).toBeGreaterThan(40)
    for (let index = 0; index < count; index += 1) {
      const box = await targets.nth(index).boundingBox()
      expect(box!.width).toBeGreaterThanOrEqual(43.5)
      expect(box!.height).toBeGreaterThanOrEqual(44)
    }
    expect(await noHorizontalScroll(page)).toBe(true)
  })
})
