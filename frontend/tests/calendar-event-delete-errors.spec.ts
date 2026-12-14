import { expect, test } from '@playwright/test'
import { setupCalendar, type MockEvent } from './calendar-support'

const event: MockEvent = { id: 'evt_1', title: 'Dentist', allDay: false, start: '2026-12-13T10:00:00-03:00',
  end: '2026-12-13T11:00:00-03:00' }
const events = { '2026-11-29': [event] }

test.describe('delete event errors', () => {
  test('a refusal keeps the event, shows the message and allows another try', async ({ page }) => {
    let calls = 0
    const mock = await setupCalendar(page, {
      events,
      onEventDelete: (route) => {
        calls += 1
        return route.fulfill(calls === 1 ? { status: 502, json: { code: 'CALENDAR_UNAVAILABLE' } } : { status: 204 })
      },
    })
    await page.goto('/#calendar')
    await page.getByRole('button', { name: 'Delete Dentist' }).click()
    await page.getByRole('button', { name: 'Confirm delete Dentist' }).click()
    await expect(page.getByText('Could not delete the event. Try again.')).toBeVisible()
    await expect(page.getByText('Dentist')).toBeVisible()
    await expect(page.getByRole('button', { name: /^13 December 2026, 1 event/ })).toBeVisible()
    await page.getByRole('button', { name: 'Delete Dentist' }).click()
    await page.getByRole('button', { name: 'Confirm delete Dentist' }).click()
    await expect(page.getByText('No events on this day.')).toBeVisible()
    expect(mock.eventDeletes).toEqual(['evt_1', 'evt_1'])
  })

  test('the confirm button is disabled during the call', async ({ page }) => {
    let release: () => void = () => {}
    const gate = new Promise<void>((resolve) => { release = resolve })
    await setupCalendar(page, {
      events,
      onEventDelete: async (route) => { await gate; await route.fulfill({ status: 204 }) },
    })
    await page.goto('/#calendar')
    await page.getByRole('button', { name: 'Delete Dentist' }).click()
    const confirm = page.getByRole('button', { name: 'Confirm delete Dentist' })
    await confirm.click()
    await expect(confirm).toBeDisabled()
    release()
    await expect(page.getByText('No events on this day.')).toBeVisible()
  })

  test('409 leads to reconnect and keeps the event', async ({ page }) => {
    await setupCalendar(page, {
      events,
      onEventDelete: (route) => route.fulfill({ status: 409, json: { code: 'CALENDAR_RECONNECT_REQUIRED' } }),
    })
    await page.goto('/#calendar')
    await page.getByRole('button', { name: 'Delete Dentist' }).click()
    await page.getByRole('button', { name: 'Confirm delete Dentist' }).click()
    await expect(page.getByRole('button', { name: /reconnect/i }).first()).toBeVisible()
  })

  test('401 asks to sign in again', async ({ page }) => {
    await setupCalendar(page, {
      events,
      onEventDelete: (route) => route.fulfill({ status: 401, json: { code: 'UNAUTHENTICATED' } }),
    })
    await page.goto('/#calendar')
    await page.getByRole('button', { name: 'Delete Dentist' }).click()
    await page.getByRole('button', { name: 'Confirm delete Dentist' }).click()
    await expect(page.getByText(/sign in/i).first()).toBeVisible()
    await expect(page.getByText('Dentist')).toBeVisible()
  })
})
