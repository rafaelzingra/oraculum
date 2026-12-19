import { expect, test } from '@playwright/test'
import { openCalendar } from './helpers'
import { connected, disconnected, GOOGLE_URL, noHorizontalScroll, setupCalendar } from './calendar-support'

test.describe('connect Google Calendar', () => {
  test('without a connection shows the invitation and one tap goes to Google', async ({ page }) => {
    const mock = await setupCalendar(page, { status: disconnected })
    await page.goto('/#family')
    await openCalendar(page)
    await expect(page.getByRole('heading', { name: 'Connect Google Calendar' })).toBeVisible()
    await expect(page.getByRole('grid')).toHaveCount(0)
    expect(mock.eventRequests).toHaveLength(0)
    expect(await noHorizontalScroll(page)).toBe(true)

    await page.getByRole('button', { name: 'Connect Google Calendar' }).click()
    await page.waitForURL(GOOGLE_URL)
    expect(mock.connectRequests).toBe(1)
  })

  test('the menu item leads to #calendar', async ({ page }) => {
    await setupCalendar(page, { status: disconnected })
    await page.goto('/#family')
    await openCalendar(page)
    expect(new URL(page.url()).hash).toBe('#calendar')
    await expect(page.getByRole('navigation', { name: 'Main navigation' })
      .getByRole('link', { name: 'Calendar', exact: true })).toHaveAttribute('aria-current', 'page')
  })

  test('shows the not-set-up message when the backend answers 503', async ({ page }) => {
    await setupCalendar(page, {
      status: disconnected,
      onConnect: (route) => route.fulfill({ status: 503, json: { error: 'x', code: 'CALENDAR_NOT_CONFIGURED' } }),
    })
    await page.goto('/#calendar')
    await page.getByRole('button', { name: 'Connect Google Calendar' }).click()
    await expect(page.getByText('Google Calendar is not set up yet. Ask the app admin.')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Connect Google Calendar' })).toBeEnabled()
  })

  test('returning with calendarError shows the failure, clears the parameter and allows another try', async ({ page }) => {
    await setupCalendar(page, { status: disconnected })
    await page.goto('/?calendarError=1#calendar')
    await expect(page.getByText('Could not connect Google Calendar. Try again.')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Connect Google Calendar' })).toBeEnabled()
    expect(new URL(page.url()).search).toBe('')
    expect(new URL(page.url()).hash).toBe('#calendar')
  })

  test('returning connected shows the current month without another tap and clears the parameter', async ({ page }) => {
    const mock = await setupCalendar(page, { status: connected })
    await page.goto('/?calendarConnected=1#calendar')
    await expect(page.getByText('Google Calendar connected.')).toBeVisible()
    await expect(page.getByRole('heading', { name: 'December 2026', exact: true })).toBeVisible()
    expect(new URL(page.url()).search).toBe('')
    expect(mock.eventRequests).toEqual([{ from: '2026-11-29', to: '2027-01-10' }])
  })

  test('reconnect required offers to reconnect and does not load events', async ({ page }) => {
    const mock = await setupCalendar(page, { status: { ...connected, reconnectRequired: true } })
    await page.goto('/#calendar')
    await expect(page.getByText('Reconnect Google Calendar to see and add events.')).toBeVisible()
    expect(mock.eventRequests).toHaveLength(0)
    await page.getByRole('button', { name: 'Reconnect', exact: true }).click()
    await page.waitForURL(GOOGLE_URL)
    expect(mock.connectRequests).toBe(1)
  })

  test('lists who could not be shared and disconnects back to the invitation', async ({ page }) => {
    const mock = await setupCalendar(page, { status: { ...connected, notShared: ['late@example.com'] } })
    await page.goto('/#calendar')
    await expect(page.getByText('Oraculum calendar · connected by person@example.com')).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Connection' })).toHaveCount(0)
    await expect(page.getByText('Not shared yet: late@example.com')).toBeVisible()
    await page.getByRole('button', { name: 'Disconnect' }).click()
    await expect(page.getByRole('heading', { name: 'Connect Google Calendar' })).toBeVisible()
    expect(mock.deletes).toBe(1)
    await expect(page.getByRole('button', { name: 'Disconnect' })).toHaveCount(0)
  })

  test('asks to reconnect when Google did not allow sharing', async ({ page }) => {
    const mock = await setupCalendar(page, {
      status: { ...connected, notShared: ['spouse@example.com'], sharePermissionMissing: true },
    })
    await page.goto('/#calendar')
    await expect(page.getByText('Not shared yet: spouse@example.com')).toBeVisible()
    await expect(page.getByText('Google did not allow sharing.', { exact: false })).toBeVisible()
    await page.getByRole('button', { name: 'Reconnect', exact: true }).click()
    await page.waitForURL(GOOGLE_URL)
    expect(mock.connectRequests).toBe(1)
  })

  test('status failure offers to try again', async ({ page }) => {
    let calls = 0
    await setupCalendar(page, { status: connected })
    await page.route('**/families/me/calendar', (route) => {
      calls += 1
      return calls === 1 ? route.fulfill({ status: 500 }) : route.fulfill({ json: connected })
    })
    await page.goto('/#calendar')
    await expect(page.getByText('Could not load the calendar.')).toBeVisible()
    await page.getByRole('button', { name: 'Try again' }).click()
    await expect(page.getByRole('heading', { name: 'December 2026', exact: true })).toBeVisible()
  })
})
