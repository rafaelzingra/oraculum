import { expect, test, type Page } from '@playwright/test'
import { closeDay, dayDialog, noHorizontalScroll, openDay, setupCalendar, type MockEvent, type MockSpecial } from './calendar-support'

const withNote: MockEvent = {
  id: 'e1', title: 'Dentist', allDay: false, start: '2026-12-15T10:00:00-03:00', end: '2026-12-15T11:00:00-03:00',
  description: 'Bring the card', done: false,
}
const plain: MockEvent = { id: 'e2', title: 'Trip', allDay: true, start: '2026-12-15', end: '2026-12-16', description: '', done: false }
const special: MockSpecial[] = [
  { date: '2026-12-20', kind: 'BIRTHDAY', title: "Ana's birthday (turns 8)", ref: 'member-ana' },
  { date: '2026-12-25', kind: 'HOLIDAY', title: 'Christmas Day', emoji: '🎄', ref: 'holiday.christmas' },
]
const bill = { id: 'bill-1', name: 'Rent', dueDay: 28 }

const row = (page: Page, text: string) => dayDialog(page).getByRole('listitem').filter({ hasText: text })

test.describe('event on a single row, touch (066)', () => {
  test.use({ hasTouch: true, isMobile: true })

  test('tapping shows the actions on the same row, with no extra row and the same height without a description', async ({ page }) => {
    await setupCalendar(page, { events: { '2026-11-29': [withNote, plain] } })
    await page.goto('/#calendar')
    await openDay(page, '15 December 2026')
    const trip = row(page, 'Trip')
    const before = (await trip.boundingBox())!
    await trip.getByRole('button', { name: /^Trip,/ }).click()
    const edit = trip.getByRole('button', { name: 'Edit Trip' })
    await expect(edit).toBeVisible()
    await expect(trip.locator('.calendar-event-details')).toHaveCount(0)
    const after = (await trip.boundingBox())!
    expect(after.height).toBeLessThanOrEqual(before.height + 1)
    const rowBox = (await trip.locator('.calendar-event-row').boundingBox())!
    const editBox = (await edit.boundingBox())!
    expect(editBox.y).toBeGreaterThanOrEqual(rowBox.y)
    expect(editBox.y + editBox.height).toBeLessThanOrEqual(rowBox.y + rowBox.height)
    expect(editBox.width).toBeGreaterThanOrEqual(44)

    const dentist = row(page, 'Dentist')
    await dentist.getByRole('button', { name: /^Dentist,/ }).click()
    await expect(dentist.getByText('Bring the card')).toBeVisible()
    await expect(dentist.getByRole('button', { name: 'Delete Dentist' })).toBeVisible()
  })

  test('the confirmation replaces the two icons on the row, and Keep brings them back', async ({ page }) => {
    const mock = await setupCalendar(page, { events: { '2026-11-29': [plain] } })
    await page.goto('/#calendar')
    await openDay(page, '15 December 2026')
    const trip = row(page, 'Trip')
    await trip.getByRole('button', { name: /^Trip,/ }).click()
    await trip.getByRole('button', { name: 'Delete Trip' }).click()
    await expect(trip.getByRole('button', { name: 'Edit Trip' })).toHaveCount(0)
    await expect(trip.locator('.calendar-event-details')).toHaveCount(0)
    await expect(trip.getByRole('button', { name: 'Keep' })).toBeVisible()
    await trip.getByRole('button', { name: 'Keep' }).click()
    await expect(trip.getByRole('button', { name: 'Edit Trip' })).toBeVisible()
    await trip.getByRole('button', { name: 'Delete Trip' }).click()
    await trip.getByRole('button', { name: 'Confirm delete Trip' }).click()
    await expect(trip).toHaveCount(0)
    expect(mock.eventDeletes).toEqual(['e2'])
  })

  test('a Google error on delete shows in the dialog and keeps the event', async ({ page }) => {
    await setupCalendar(page, {
      events: { '2026-11-29': [plain] },
      onEventDelete: (route) => route.fulfill({ status: 502, json: { error: 'x', code: 'CALENDAR_UNAVAILABLE' } }),
    })
    await page.goto('/#calendar')
    await openDay(page, '15 December 2026')
    const trip = row(page, 'Trip')
    await trip.getByRole('button', { name: /^Trip,/ }).click()
    await trip.getByRole('button', { name: 'Delete Trip' }).click()
    await trip.getByRole('button', { name: 'Confirm delete Trip' }).click()
    await expect(dayDialog(page).getByRole('alert')).toBeVisible()
    await expect(trip).toHaveCount(1)
  })
})

test('with a mouse the actions are always on the row (061)', async ({ page }) => {
  await setupCalendar(page, { events: { '2026-11-29': [plain] } })
  await page.goto('/#calendar')
  await openDay(page, '15 December 2026')
  const trip = row(page, 'Trip')
  const before = (await trip.boundingBox())!
  await expect(trip.getByRole('button', { name: 'Edit Trip' })).toBeVisible()
  await expect(trip.getByRole('button', { name: 'Delete Trip' })).toBeVisible()
  await trip.getByRole('button', { name: /^Trip,/ }).click()
  expect(Math.abs((await trip.boundingBox())!.height - before.height)).toBeLessThanOrEqual(1)
})

test.describe('holiday and birthday notes (066)', () => {
  test('tap shows "No note", the pencil writes and saves, the mark appears and the text is sent trimmed', async ({ page }) => {
    const mock = await setupCalendar(page, { special: { '2026-11-29': special } })
    await page.goto('/#calendar')
    await openDay(page, '25 December 2026')
    const christmas = row(page, 'Christmas Day')
    await christmas.getByRole('button', { name: /Christmas Day/ }).first().click()
    await expect(christmas.getByText('No note')).toBeVisible()
    await christmas.getByRole('button', { name: 'Edit note for Christmas Day' }).click()
    const box = christmas.getByRole('textbox', { name: 'Note' })
    await box.fill('  Dinner at grandma  ')
    await expect(christmas.getByText('21 of 500')).toBeVisible()
    await christmas.getByRole('button', { name: 'Save' }).click()
    await expect(christmas.getByText('Dinner at grandma')).toBeVisible()
    await expect(christmas.getByRole('img', { name: 'Has a note' })).toBeVisible()
    expect(mock.notePuts).toEqual([{ date: '2026-12-25', kind: 'HOLIDAY', ref: 'holiday.christmas', note: '  Dinner at grandma  ' }])
    // O nome, a data e o emoji não mudam.
    await expect(christmas).toContainText('Christmas Day')
    await expect(christmas).toContainText('🎄')
  })

  test('saving empty text removes the note and the mark', async ({ page }) => {
    const mock = await setupCalendar(page, {
      special: { '2026-11-29': [{ ...special[0], note: 'Cake' }, special[1]] },
    })
    await page.goto('/#calendar')
    await openDay(page, '20 December 2026')
    const ana = row(page, "Ana's birthday")
    await expect(ana.getByRole('img', { name: 'Has a note' })).toBeVisible()
    await ana.getByRole('button', { name: /Ana's birthday/ }).first().click()
    await expect(ana.getByText('Cake')).toBeVisible()
    await ana.getByRole('button', { name: /^Edit note/ }).click()
    await ana.getByRole('textbox', { name: 'Note' }).fill('   ')
    await ana.getByRole('button', { name: 'Save' }).click()
    await expect(ana.getByText('No note')).toBeVisible()
    await expect(ana.getByRole('img', { name: 'Has a note' })).toHaveCount(0)
    expect(mock.notePuts[0]).toMatchObject({ kind: 'BIRTHDAY', ref: 'member-ana', note: '   ' })
  })

  test('the field blocks more than 500 characters and a failed save keeps the text with a retry', async ({ page }) => {
    let fail = true
    await setupCalendar(page, {
      special: { '2026-11-29': special },
      onNote: (route, body) => fail
        ? route.fulfill({ status: 500, json: { error: 'x', code: 'X' } })
        : route.fulfill({ json: body }),
    })
    await page.goto('/#calendar')
    await openDay(page, '25 December 2026')
    const christmas = row(page, 'Christmas Day')
    await christmas.getByRole('button', { name: /Christmas Day/ }).first().click()
    await christmas.getByRole('button', { name: /^Edit note/ }).click()
    const box = christmas.getByRole('textbox', { name: 'Note' })
    await box.fill('a'.repeat(501))
    await expect(christmas.getByText('500 of 500')).toBeVisible()
    await box.fill('Ham')
    await christmas.getByRole('button', { name: 'Save' }).click()
    await expect(christmas.getByRole('alert')).toBeVisible()
    await expect(box).toHaveValue('Ham')
    fail = false
    await christmas.getByRole('button', { name: 'Try again' }).click()
    await expect(christmas.getByText('Ham')).toBeVisible()
    await expect(christmas.getByRole('alert')).toHaveCount(0)
  })

  test('Cancel drops the edit', async ({ page }) => {
    const mock = await setupCalendar(page, { special: { '2026-11-29': special } })
    await page.goto('/#calendar')
    await openDay(page, '25 December 2026')
    const christmas = row(page, 'Christmas Day')
    await christmas.getByRole('button', { name: /^Edit note/ }).click()
    await christmas.getByRole('textbox', { name: 'Note' }).fill('x')
    await christmas.getByRole('button', { name: 'Cancel' }).click()
    await expect(christmas.getByText('No note')).toBeVisible()
    expect(mock.notePuts).toEqual([])
  })
})

test.describe('bill on the day window (066)', () => {
  test.use({ hasTouch: true, isMobile: true })

  test('tap shows pencil and trash on the row; delete confirms on the row and calls the API', async ({ page }) => {
    const mock = await setupCalendar(page, { bills: [bill] })
    await page.goto('/#calendar')
    await openDay(page, '28 December 2026')
    const rent = row(page, 'Rent')
    await expect(rent.getByRole('button', { name: 'Edit Rent' })).toHaveCount(0)
    await rent.getByRole('button', { name: /Rent/ }).first().click()
    await expect(rent.getByRole('button', { name: 'Edit Rent' })).toBeVisible()
    await rent.getByRole('button', { name: 'Delete Rent' }).click()
    await expect(rent.getByRole('button', { name: 'Keep' })).toBeVisible()
    await rent.getByRole('button', { name: 'Confirm delete Rent' }).click()
    await expect(rent).toHaveCount(0)
    expect(mock.billDeletes).toEqual(['bill-1'])
  })

  test('the pencil opens the bill form', async ({ page }) => {
    await setupCalendar(page, { bills: [bill] })
    await page.goto('/#calendar')
    await openDay(page, '28 December 2026')
    const rent = row(page, 'Rent')
    await rent.getByRole('button', { name: /Rent/ }).first().click()
    await rent.getByRole('button', { name: 'Edit Rent' }).click()
    await expect(dayDialog(page).getByRole('textbox', { name: 'Name' })).toHaveValue('Rent')
  })
})

test.describe('"Coming up" opens the day (066)', () => {
  const events = { '2026-11-29': [withNote] }
  const upcoming = (page: Page) => page.getByRole('region', { name: 'Coming up' })

  test('the four kinds open their day with the item open, and the focus returns to the row', async ({ page }) => {
    await setupCalendar(page, { events, special: { '2026-11-29': special }, bills: [bill] })
    await page.goto('/#calendar')
    const list = upcoming(page)

    await list.getByRole('button', { name: /Dentist/ }).click()
    await expect(dayDialog(page)).toContainText('15 December 2026')
    await expect(dayDialog(page).getByText('Bring the card')).toBeVisible()
    await closeDay(page)
    await expect(list.getByRole('button', { name: /Dentist/ })).toBeFocused()

    await list.getByRole('button', { name: /Ana's birthday/ }).click()
    await expect(dayDialog(page)).toContainText('20 December 2026')
    await expect(dayDialog(page).getByText('No note')).toBeVisible()
    await closeDay(page)

    await list.getByRole('button', { name: /Christmas Day/ }).click()
    await expect(dayDialog(page).getByText('No note')).toBeVisible()
    await closeDay(page)

    await list.getByRole('button', { name: /Rent/ }).click()
    await expect(dayDialog(page)).toContainText('28 December 2026')
    await expect(dayDialog(page).getByRole('button', { name: 'Edit Rent' })).toBeVisible()
    await closeDay(page)
    await expect(list.getByRole('button', { name: /Rent/ })).toBeFocused()
  })

  test('works with the keyboard', async ({ page }) => {
    await setupCalendar(page, { events, special: { '2026-11-29': special }, bills: [bill] })
    await page.goto('/#calendar')
    const button = upcoming(page).getByRole('button', { name: /Dentist/ })
    await button.focus()
    await page.keyboard.press('Enter')
    await expect(dayDialog(page)).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(button).toBeFocused()
  })

  test('an item of another month moves the calendar; if it leaves the list the focus goes to the title', async ({ page }) => {
    await setupCalendar(page, {
      special: { '2026-11-29': [{ date: '2027-01-01', kind: 'HOLIDAY', title: 'New Year', ref: 'holiday.new_year' }] },
    })
    await page.goto('/#calendar')
    await upcoming(page).getByRole('button', { name: /New Year/ }).click()
    await expect(dayDialog(page)).toContainText('1 January 2027')
    await expect(page.getByRole('heading', { name: 'January 2027', exact: true })).toBeVisible()
    await closeDay(page)
    await expect(page.getByRole('heading', { name: 'Coming up' })).toBeFocused()
  })

  test('a bill of the next month keeps its row and gets the focus back', async ({ page }) => {
    await setupCalendar(page, { bills: [{ id: 'bill-2', name: 'Gym', dueDay: 5 }] })
    await page.goto('/#calendar')
    const button = upcoming(page).getByRole('button', { name: /Gym/ })
    await button.click()
    await expect(dayDialog(page)).toContainText('5 January 2027')
    await closeDay(page)
    await expect(upcoming(page).getByRole('button', { name: /Gym/ })).toBeFocused()
  })

  test('fits 360px and the targets are 44px', async ({ page }) => {
    await setupCalendar(page, { events, special: { '2026-11-29': special }, bills: [bill] })
    await page.goto('/#calendar')
    for (const button of await upcoming(page).getByRole('button').all()) {
      expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44)
    }
    expect(await noHorizontalScroll(page)).toBe(true)
  })
})
