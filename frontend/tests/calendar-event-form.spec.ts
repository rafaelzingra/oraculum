import { expect, test } from '@playwright/test'
import { created, dayDialog, noHorizontalScroll, openDay, setupCalendar } from './calendar-support'

test.describe('create event', () => {
  test('saves a timed event on the selected day without reloading the month', async ({ page }) => {
    const mock = await setupCalendar(page)
    await page.goto('/#calendar')
    await openDay(page, '15 December 2026')
    await page.getByRole('button', { name: '+ Event' }).click()
    const form = page.getByRole('form', { name: 'New event' })
    await expect(form.getByLabel('Date')).toHaveValue('2026-12-15')
    await form.getByLabel('Title').fill('Dentist')
    await form.getByLabel('Start').fill('10:00')
    await form.getByLabel('End').fill('11:00')
    await form.getByLabel('Description (optional)').fill('Bring the card')
    expect(await noHorizontalScroll(page)).toBe(true)
    await form.getByRole('button', { name: 'Save event' }).click()

    await expect(page.getByRole('form', { name: 'New event' })).toHaveCount(0)
    await expect(dayDialog(page).getByRole('listitem')).toContainText('Dentist')
    await expect(dayDialog(page).getByRole('listitem')).toContainText('10:00 - 11:00')
    await expect(page.getByRole('button', { name: /^15 December 2026, 1 event/ })).toBeVisible()
    expect(mock.posts).toEqual([{ title: 'Dentist', date: '2026-12-15', allDay: false, startTime: '10:00',
      endTime: '11:00', description: 'Bring the card' }])
    expect(mock.eventRequests).toHaveLength(1)
  })

  test('All day hides the times and sends no times', async ({ page }) => {
    const mock = await setupCalendar(page)
    await page.goto('/#calendar')
    await openDay(page, '13 December 2026')
    await page.getByRole('button', { name: '+ Event' }).click()
    const form = page.getByRole('form', { name: 'New event' })
    await expect(form.getByLabel('Start')).toBeVisible()
    await form.getByLabel('All day').check()
    await expect(form.getByLabel('Start')).toHaveCount(0)
    await expect(form.getByLabel('End')).toHaveCount(0)
    await form.getByLabel('Title').fill('Holiday')
    await form.getByRole('button', { name: 'Save event' }).click()
    await expect(dayDialog(page).getByRole('listitem')).toContainText('Holiday')
    await expect(dayDialog(page).getByRole('listitem')).toContainText('All day')
    expect(mock.posts).toEqual([{ title: 'Holiday', date: '2026-12-13', allDay: true }])
  })

  test('invalid data shows the error and sends nothing', async ({ page }) => {
    const mock = await setupCalendar(page)
    await page.goto('/#calendar')
    await openDay(page, '13 December 2026')
    await page.getByRole('button', { name: '+ Event' }).click()
    const form = page.getByRole('form', { name: 'New event' })
    await form.getByRole('button', { name: 'Save event' }).click()
    await expect(form.getByText('Enter a title.')).toBeVisible()
    await form.getByLabel('Title').fill('Meeting')
    await form.getByRole('button', { name: 'Save event' }).click()
    await expect(form.getByText('Enter the start and end times.')).toBeVisible()
    await form.getByLabel('Start').fill('11:00')
    await form.getByLabel('End').fill('10:00')
    await form.getByRole('button', { name: 'Save event' }).click()
    await expect(form.getByText('The end must be after the start.')).toBeVisible()
    expect(mock.posts).toHaveLength(0)
  })

  test('a Google failure keeps the form open with the typed data', async ({ page }) => {
    let attempts = 0
    const mock = await setupCalendar(page, {
      onPost: (route, body) => {
        attempts += 1
        return attempts === 1
          ? route.fulfill({ status: 502, json: { error: 'x', code: 'CALENDAR_UNAVAILABLE' } })
          : route.fulfill({ status: 201, json: created(body) })
      },
    })
    await page.goto('/#calendar')
    await openDay(page, '13 December 2026')
    await page.getByRole('button', { name: '+ Event' }).click()
    const form = page.getByRole('form', { name: 'New event' })
    await form.getByLabel('Title').fill('Dentist')
    await form.getByLabel('Start').fill('10:00')
    await form.getByLabel('End').fill('11:00')
    await form.getByRole('button', { name: 'Save event' }).click()
    await expect(form.getByText('Could not save the event. Try again.')).toBeVisible()
    await expect(form.getByLabel('Title')).toHaveValue('Dentist')
    await expect(form.getByLabel('Start')).toHaveValue('10:00')
    await form.getByRole('button', { name: 'Save event' }).click()
    await expect(page.getByRole('form', { name: 'New event' })).toHaveCount(0)
    await expect(dayDialog(page).getByRole('listitem')).toContainText('Dentist')
    expect(mock.posts).toHaveLength(2)
  })

  test('cancel closes the form without sending', async ({ page }) => {
    const mock = await setupCalendar(page)
    await page.goto('/#calendar')
    await openDay(page, '13 December 2026')
    await page.getByRole('button', { name: '+ Event' }).click()
    await page.getByRole('button', { name: 'Cancel' }).click()
    await expect(page.getByRole('form', { name: 'New event' })).toHaveCount(0)
    expect(mock.posts).toHaveLength(0)
  })

  test('revoked access on save leads to reconnect', async ({ page }) => {
    await setupCalendar(page, {
      onPost: (route) => route.fulfill({ status: 409, json: { error: 'x', code: 'CALENDAR_RECONNECT_REQUIRED' } }),
    })
    await page.goto('/#calendar')
    await openDay(page, '13 December 2026')
    await page.getByRole('button', { name: '+ Event' }).click()
    const form = page.getByRole('form', { name: 'New event' })
    await form.getByLabel('Title').fill('Holiday')
    await form.getByLabel('All day').check()
    await form.getByRole('button', { name: 'Save event' }).click()
    await expect(page.getByText('Reconnect Google Calendar to see and add events.')).toBeVisible()
  })
})
