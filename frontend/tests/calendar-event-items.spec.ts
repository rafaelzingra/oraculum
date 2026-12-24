import { expect, test } from '@playwright/test'
import { dayDialog, openDay, openEvent, setupCalendar, type MockEvent } from './calendar-support'

const dentist: MockEvent = {
  id: 'e1', title: 'Dentist', allDay: false, start: '2026-12-15T10:00:00-03:00', end: '2026-12-15T11:00:00-03:00',
  description: 'Bring the card\nSecond line', done: false,
}
const trip: MockEvent = { id: 'e2', title: 'Trip', allDay: true, start: '2026-12-15', end: '2026-12-16', description: '', done: false }
const events = { '2026-11-29': [dentist, trip] }

test.describe('day list and actions (057)', () => {
  test('lists events, birthdays, holidays and bills in one list', async ({ page }) => {
    await setupCalendar(page, {
      events, bills: [{ id: 'b1', name: 'Rent', dueDay: 15 }],
      special: { '2026-11-29': [{ date: '2026-12-15', kind: 'BIRTHDAY', title: 'Ana' }, { date: '2026-12-15', kind: 'HOLIDAY', title: 'Fair' }] },
    })
    await page.goto('/#calendar')
    await openDay(page, '15 December 2026')
    const items = dayDialog(page).getByRole('listitem')
    await expect(items).toHaveCount(5)
    for (const text of ['Dentist', 'Trip', 'Ana', 'Fair', 'Rent']) await expect(items.filter({ hasText: text })).toHaveCount(1)
    await expect(dayDialog(page).getByRole('checkbox')).toHaveCount(2)
  })

  test('marks and unmarks as done, struck through, and sends the PATCH', async ({ page }) => {
    const mock = await setupCalendar(page, { events })
    await page.goto('/#calendar')
    await openDay(page, '15 December 2026')
    const box = dayDialog(page).getByRole('checkbox', { name: 'Mark Dentist as done' })
    await box.check()
    await expect(box).toBeChecked()
    await expect(dayDialog(page).getByRole('listitem').filter({ hasText: 'Dentist' })).toHaveClass(/calendar-event-item--done/)
    expect(mock.dones).toEqual([{ id: 'e1', done: true }])
    await box.uncheck()
    await expect(box).not.toBeChecked()
    expect(mock.dones).toEqual([{ id: 'e1', done: true }, { id: 'e1', done: false }])
  })

  test('a failed mark undoes the box and says so in the row', async ({ page }) => {
    await setupCalendar(page, {
      events, onEventDone: (route) => route.fulfill({ status: 502, json: { error: 'x', code: 'CALENDAR_UNAVAILABLE' } }),
    })
    await page.goto('/#calendar')
    await openDay(page, '15 December 2026')
    const box = dayDialog(page).getByRole('checkbox', { name: 'Mark Dentist as done' })
    await box.click()
    await expect(dayDialog(page).getByText('Could not update the event. Try again.')).toBeVisible()
    await expect(box).not.toBeChecked()
  })

  test('marking an event that no longer exists removes it and says so', async ({ page }) => {
    await setupCalendar(page, {
      events, onEventDone: (route) => route.fulfill({ status: 404, json: { error: 'x', code: 'EVENT_NOT_FOUND' } }),
    })
    await page.goto('/#calendar')
    await openDay(page, '15 December 2026')
    await dayDialog(page).getByRole('checkbox', { name: 'Mark Dentist as done' }).click()
    await expect(dayDialog(page).getByText('This event no longer exists in the calendar.')).toBeVisible()
    await expect(dayDialog(page).getByRole('listitem').filter({ hasText: 'Dentist' })).toHaveCount(0)
  })

  test('tapping shows the description as plain text with edit and delete', async ({ page }) => {
    await setupCalendar(page, { events })
    await page.goto('/#calendar')
    await openDay(page, '15 December 2026')
    await expect(dayDialog(page).getByText('Bring the card')).toHaveCount(0)
    await openEvent(page, 'Dentist')
    await expect(dayDialog(page).getByText('Bring the card')).toBeVisible()
    await expect(dayDialog(page).getByRole('button', { name: 'Edit Dentist' })).toBeVisible()
    await expect(dayDialog(page).getByRole('button', { name: 'Delete Dentist' })).toBeVisible()
  })

  test('a description with HTML tags is shown literally and creates no element', async ({ page }) => {
    const html = '<b>oi</b><script>window.hacked = 1</script>'
    await setupCalendar(page, { events: { '2026-11-29': [{ ...dentist, description: html }] } })
    await page.goto('/#calendar')
    await openDay(page, '15 December 2026')
    await openEvent(page, 'Dentist')
    await expect(dayDialog(page).locator('.calendar-event-description')).toHaveText(html)
    await expect(dayDialog(page).locator('.calendar-event-description b, .calendar-event-description script')).toHaveCount(0)
    expect(await page.evaluate(() => (window as unknown as { hacked?: number }).hacked)).toBeUndefined()
  })

  test('deleting asks for confirmation and removes the event', async ({ page }) => {
    const mock = await setupCalendar(page, { events })
    await page.goto('/#calendar')
    await openDay(page, '15 December 2026')
    await openEvent(page, 'Dentist')
    await dayDialog(page).getByRole('button', { name: 'Delete Dentist' }).click()
    expect(mock.eventDeletes).toEqual([])
    await dayDialog(page).getByRole('button', { name: 'Confirm delete Dentist' }).click()
    await expect(dayDialog(page).getByRole('listitem').filter({ hasText: 'Dentist' })).toHaveCount(0)
    expect(mock.eventDeletes).toEqual(['e1'])
  })

  test.describe('touch only', () => {
  test.use({ hasTouch: true, isMobile: true })
  test('multi-day and midnight-crossing events have no pencil and show the Google note', async ({ page }) => {
    await setupCalendar(page, {
      events: { '2026-11-29': [
        { id: 'm1', title: 'Camp', allDay: true, start: '2026-12-15', end: '2026-12-17', description: '', done: false },
        { id: 'm2', title: 'Night', allDay: false, start: '2026-12-15T23:00:00-03:00', end: '2026-12-16T01:00:00-03:00', description: '', done: false },
        { id: 'm3', title: 'Late', allDay: false, start: '2026-12-15T22:00:00-03:00', end: '2026-12-16T00:00:00-03:00', description: '', done: false },
        { id: 'm4', title: 'Single', allDay: true, start: '2026-12-15', end: '2026-12-16', description: '', done: false },
      ] },
    })
    await page.goto('/#calendar')
    await openDay(page, '15 December 2026')
    for (const title of ['Camp', 'Night', 'Late']) {
      await openEvent(page, title)
      await expect(dayDialog(page).getByRole('button', { name: `Edit ${title}` })).toHaveCount(0)
    }
    await expect(dayDialog(page).getByText('Multi-day event: adjust it in Google Calendar.')).toHaveCount(3)
    await openEvent(page, 'Single')
    await expect(dayDialog(page).getByRole('button', { name: 'Edit Single' })).toBeVisible()
  })
  })
})

test.describe('swipe (057)', () => {
  // Só toque: com mouse as ações já ficam à vista (Feature 061).
  test.use({ hasTouch: true, isMobile: true })

  async function swipe(page: import('@playwright/test').Page, pointerType: string) {
    const row = dayDialog(page).locator('.calendar-event-row').first()
    const box = (await row.boundingBox())!
    const y = box.y + box.height / 2
    await row.dispatchEvent('pointerdown', { pointerType, clientX: box.x + 250, clientY: y, isPrimary: true })
    await row.dispatchEvent('pointerup', { pointerType, clientX: box.x + 150, clientY: y, isPrimary: true })
  }

  test('a touch drag of 56 px or more reveals the actions', async ({ page }) => {
    await setupCalendar(page, { events: { '2026-11-29': [dentist] } })
    await page.goto('/#calendar')
    await openDay(page, '15 December 2026')
    await swipe(page, 'touch')
    await expect(dayDialog(page).getByRole('button', { name: 'Delete Dentist' })).toBeVisible()
  })

  test('the same drag with a mouse does nothing', async ({ page }) => {
    await setupCalendar(page, { events: { '2026-11-29': [dentist] } })
    await page.goto('/#calendar')
    await openDay(page, '15 December 2026')
    await swipe(page, 'mouse')
    await expect(dayDialog(page).getByRole('button', { name: 'Delete Dentist' })).toHaveCount(0)
  })
})
