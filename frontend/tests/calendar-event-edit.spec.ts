import { expect, test } from '@playwright/test'
import { dayButton, dayDialog, openDay, openEvent, setupCalendar, type MockEvent } from './calendar-support'

const dentist: MockEvent = {
  id: 'e1', title: 'Dentist', allDay: false, start: '2026-12-15T10:00:00-03:00', end: '2026-12-15T11:00:00-03:00',
  description: 'Bring the card', done: false,
}
const events = { '2026-11-29': [dentist] }

async function startEdit(page: import('@playwright/test').Page) {
  await page.goto('/#calendar')
  await openDay(page, '15 December 2026')
  await openEvent(page, 'Dentist')
  await dayDialog(page).getByRole('button', { name: 'Edit Dentist' }).click()
  return page.getByRole('form', { name: 'Edit event' })
}

test.describe('edit and add inside the window (057)', () => {
  test('the form comes filled; saving on the same day sends a PUT and returns to the list without reloading the month', async ({ page }) => {
    const mock = await setupCalendar(page, { events })
    const form = await startEdit(page)
    await expect(form.getByLabel('Title')).toHaveValue('Dentist')
    await expect(form.getByLabel('Date')).toHaveValue('2026-12-15')
    await expect(form.getByLabel('Start')).toHaveValue('10:00')
    await expect(form.getByLabel('Description (optional)')).toHaveValue('Bring the card')
    await form.getByLabel('Title').fill('Orthodontist')
    await form.getByRole('button', { name: 'Save event' }).click()
    await expect(form).toHaveCount(0)
    await expect(dayDialog(page).getByRole('listitem').filter({ hasText: 'Orthodontist' })).toHaveCount(1)
    await expect(dayDialog(page).getByRole('listitem').filter({ hasText: 'Dentist' })).toHaveCount(0)
    expect(mock.puts).toEqual([{ id: 'e1', body: { title: 'Orthodontist', date: '2026-12-15', allDay: false, startTime: '10:00',
      endTime: '11:00', description: 'Bring the card' } }])
    expect(mock.eventRequests).toHaveLength(1)
  })

  test('moving to another day shows that day with the event and updates the grid marks', async ({ page }) => {
    await setupCalendar(page, { events })
    const form = await startEdit(page)
    await form.getByLabel('Date').fill('2026-12-18')
    await form.getByRole('button', { name: 'Save event' }).click()
    await expect(dayDialog(page).getByRole('heading', { name: '18 December 2026', exact: true })).toBeVisible()
    await expect(dayDialog(page).getByRole('listitem').filter({ hasText: 'Dentist' })).toHaveCount(1)
    await page.keyboard.press('Escape')
    await expect(dayButton(page, '18 December 2026, 1 event')).toBeVisible()
    await expect(dayButton(page, '15 December 2026$')).toBeVisible()
  })

  test('a refusal keeps the form with the typed data and the event unchanged', async ({ page }) => {
    await setupCalendar(page, { events, onEventPut: (route) => route.fulfill({ status: 502, json: { error: 'x', code: 'CALENDAR_UNAVAILABLE' } }) })
    const form = await startEdit(page)
    await form.getByLabel('Title').fill('Changed')
    await form.getByRole('button', { name: 'Save event' }).click()
    await expect(form.getByText('Could not save the changes. Try again.')).toBeVisible()
    await expect(form.getByLabel('Title')).toHaveValue('Changed')
    await form.getByRole('button', { name: 'Cancel' }).click()
    await expect(dayDialog(page).getByRole('listitem').filter({ hasText: 'Dentist' })).toHaveCount(1)
  })

  test('an event that no longer exists leaves the screen and the window returns to the list', async ({ page }) => {
    await setupCalendar(page, { events, onEventPut: (route) => route.fulfill({ status: 404, json: { error: 'x', code: 'EVENT_NOT_FOUND' } }) })
    const form = await startEdit(page)
    await form.getByRole('button', { name: 'Save event' }).click()
    await expect(form).toHaveCount(0)
    await expect(dayDialog(page).getByText('This event no longer exists in the calendar.')).toBeVisible()
    await expect(dayDialog(page).getByText('No events on this day.')).toBeVisible()
  })

  test('a 2001-character description shows the error and sends nothing', async ({ page }) => {
    const mock = await setupCalendar(page, { events })
    const form = await startEdit(page)
    await form.getByLabel('Description (optional)').fill('x'.repeat(2001))
    await form.getByRole('button', { name: 'Save event' }).click()
    await expect(form.getByText('The description can have up to 2000 characters.')).toBeVisible()
    expect(mock.puts).toEqual([])
    expect(await form.getByLabel('Description (optional)').inputValue()).toHaveLength(2001)
  })

  test('adds an event and a bill from inside the window', async ({ page }) => {
    const mock = await setupCalendar(page)
    await page.goto('/#calendar')
    await openDay(page, '16 December 2026')
    await dayDialog(page).getByRole('button', { name: '+ Event' }).click()
    const form = page.getByRole('form', { name: 'New event' })
    await form.getByLabel('Title').fill('Lunch')
    await form.getByLabel('All day').check()
    await form.getByRole('button', { name: 'Save event' }).click()
    await expect(dayDialog(page).getByRole('listitem').filter({ hasText: 'Lunch' })).toHaveCount(1)
    await dayDialog(page).getByRole('button', { name: '+ Bill' }).click()
    const bill = page.getByRole('form', { name: 'New bill' })
    await expect(bill.getByLabel('Due day')).toHaveValue('16')
    await bill.getByLabel('Name').fill('Water')
    await bill.getByRole('button', { name: 'Save bill' }).click()
    await expect(dayDialog(page).getByRole('listitem').filter({ hasText: 'Water' })).toHaveCount(1)
    expect(mock.posts).toHaveLength(1)
    expect(mock.billPosts).toHaveLength(1)
  })
})
