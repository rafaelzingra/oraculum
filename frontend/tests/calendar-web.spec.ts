import { expect, test, type Page } from '@playwright/test'
import { dayItems, DAY_ITEMS_SHOWN } from '../src/services/calendarDayItems'
import { dayDialog, noHorizontalScroll, openDay, setupCalendar, type MockEvent } from './calendar-support'

// Feature 061: calendário no computador (US1), ações com mouse (US2).
const dentist: MockEvent = { id: 'e1', title: 'Dentist', allDay: false, start: '2026-12-15T10:00:00-03:00', end: '2026-12-15T11:00:00-03:00', description: 'Bring the card' }
const lunch: MockEvent = { id: 'e2', title: 'Lunch', allDay: false, start: '2026-12-15T12:00:00-03:00', end: '2026-12-15T13:00:00-03:00' }
const camp: MockEvent = { id: 'e3', title: 'Camp', allDay: true, start: '2026-12-20', end: '2026-12-22' }
const events = { '2026-11-29': [dentist, lunch, camp] }
const special = { '2026-11-29': [{ date: '2026-12-15', kind: 'BIRTHDAY' as const, title: 'Ana' }] }

async function open(page: Page, width: number, height = 900) {
  const mock = await setupCalendar(page, { events, special, bills: [{ id: 'b1', name: 'Rent', dueDay: 15 }] })
  await page.setViewportSize({ width, height })
  await page.goto('/#calendar')
  await expect(page.getByRole('button', { name: /^15 December 2026, 2 events/ })).toBeVisible()
  return mock
}

test.describe('dayItems', () => {
  test('orders events, birthdays, holidays and bills, and the month shows two names', () => {
    const items = dayItems(
      [{ id: 'e', title: 'Event', allDay: true, start: '2026-12-15', end: '2026-12-16', description: '', done: false, emoji: '' }],
      [{ date: '2026-12-15', kind: 'HOLIDAY', title: 'Fair', emoji: '' }, { date: '2026-12-15', kind: 'BIRTHDAY', title: 'Ana', emoji: '' }],
      [{ id: 'b', name: 'Rent', dueDay: 15 }],
    )
    expect(items.map((item) => item.title)).toEqual(['Event', 'Ana', 'Fair', 'Rent'])
    expect(items.map((item) => item.kind)).toEqual(['event', 'birthday', 'holiday', 'bill'])
    expect(items.slice(0, DAY_ITEMS_SHOWN)).toHaveLength(2)
    expect(items.length - DAY_ITEMS_SHOWN).toBe(2)
  })
})

test.describe('big month on the computer (US1)', () => {
  test('1440 px: whole month in view, tall days, two names and +N, upcoming beside the month', async ({ page }) => {
    await open(page, 1440)
    const month = page.locator('section.calendar-month')
    const monthBox = (await month.boundingBox())!
    expect(monthBox.y + monthBox.height).toBeLessThanOrEqual(900)
    const day = page.getByRole('button', { name: /^15 December 2026/ })
    expect((await day.boundingBox())!.height).toBeGreaterThanOrEqual(90)
    await expect(day.locator('.calendar-day-item')).toHaveCount(2)
    await expect(day.locator('.calendar-day-item').first()).toContainText('Dentist')
    await expect(day.locator('.calendar-day-more')).toHaveText('+2')
    await expect(page.getByRole('button', { name: /^20 December 2026/ }).locator('.calendar-day-item')).toHaveCount(1)
    const upcoming = (await page.locator('section.calendar-upcoming').boundingBox())!
    expect(upcoming.x).toBeGreaterThanOrEqual(monthBox.x + monthBox.width)
    expect(Math.abs(upcoming.y - monthBox.y)).toBeLessThan(4)
    expect(await noHorizontalScroll(page)).toBe(true)
  })

  test('1100 px: upcoming still beside the month', async ({ page }) => {
    await open(page, 1100)
    const monthBox = (await page.locator('section.calendar-month').boundingBox())!
    const upcoming = (await page.locator('section.calendar-upcoming').boundingBox())!
    expect(upcoming.x).toBeGreaterThanOrEqual(monthBox.x + monthBox.width)
  })

  for (const width of [1099, 768]) {
    test(`${width} px: upcoming below the month`, async ({ page }) => {
      await open(page, width)
      const monthBox = (await page.locator('section.calendar-month').boundingBox())!
      const upcoming = (await page.locator('section.calendar-upcoming').boundingBox())!
      expect(upcoming.y).toBeGreaterThanOrEqual(monthBox.y + monthBox.height)
      await expect(page.getByRole('button', { name: /^15 December 2026/ }).locator('.calendar-day-item')).toHaveCount(2)
      expect(await noHorizontalScroll(page)).toBe(true)
    })
  }

  test('360 px: day shows emoji marks only and stays 44 px', async ({ page }) => {
    await open(page, 360, 740)
    const day = page.getByRole('button', { name: /^15 December 2026/ })
    await expect(day.locator('.calendar-day-items')).toBeHidden()
    await expect(day.locator('.calendar-marks')).toBeVisible()
    expect((await day.boundingBox())!.height).toBeLessThan(70)
    expect(await noHorizontalScroll(page)).toBe(true)
  })
})

test.describe('actions with a mouse (US2)', () => {
  test('pencil and trash are visible without a click; the name opens the description', async ({ page }) => {
    await setupCalendar(page, { events })
    await page.goto('/#calendar')
    await openDay(page, '15 December 2026')
    const window = dayDialog(page)
    await expect(window.getByRole('button', { name: 'Edit Dentist' })).toBeVisible()
    await expect(window.getByRole('button', { name: 'Delete Dentist' })).toBeVisible()
    await expect(window.getByText('Bring the card')).toHaveCount(0)
    await window.getByRole('button', { name: /^Dentist,/ }).click()
    await expect(window.getByText('Bring the card')).toBeVisible()
  })

  test('trash, confirm and the event goes away', async ({ page }) => {
    const mock = await setupCalendar(page, { events })
    await page.goto('/#calendar')
    await openDay(page, '15 December 2026')
    await dayDialog(page).getByRole('button', { name: 'Delete Dentist' }).click()
    await dayDialog(page).getByRole('button', { name: 'Confirm delete Dentist' }).click()
    await expect(dayDialog(page).getByText('Dentist')).toHaveCount(0)
    expect(mock.eventDeletes).toEqual(['e1'])
  })

  test('a Google failure shows the error and keeps the event', async ({ page }) => {
    await setupCalendar(page, { events, onEventDelete: (route) => route.fulfill({ status: 502, json: { code: 'CALENDAR_UNAVAILABLE' } }) })
    await page.goto('/#calendar')
    await openDay(page, '15 December 2026')
    await dayDialog(page).getByRole('button', { name: 'Delete Dentist' }).click()
    await dayDialog(page).getByRole('button', { name: 'Confirm delete Dentist' }).click()
    await expect(dayDialog(page).getByText('Could not delete the event. Try again.')).toBeVisible()
    await expect(dayDialog(page).getByRole('button', { name: /^Dentist,/ })).toBeVisible()
  })

  test('a multi-day event shows trash and the note, without a pencil', async ({ page }) => {
    await setupCalendar(page, { events })
    await page.goto('/#calendar')
    await openDay(page, '20 December 2026')
    const window = dayDialog(page)
    await expect(window.getByRole('button', { name: 'Delete Camp' })).toBeVisible()
    await expect(window.getByText('Multi-day event: adjust it in Google Calendar.')).toBeVisible()
    await expect(window.getByRole('button', { name: 'Edit Camp' })).toHaveCount(0)
  })
})

test.describe('mouse and touch together (US2)', () => {
  // O Chromium emulado com toque só informa ponteiro grosso; o script faz o aparelho dizer que também há mouse.
  test.use({ hasTouch: true, isMobile: true })
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      const original = window.matchMedia.bind(window)
      window.matchMedia = (query: string) => {
        const media = original(query)
        if (!query.includes('any-pointer: fine')) return media
        return new Proxy(media, { get: (target, key) => key === 'matches' ? true : Reflect.get(target, key) === undefined ? undefined : typeof target[key as keyof MediaQueryList] === 'function' ? (target[key as keyof MediaQueryList] as () => unknown).bind(target) : target[key as keyof MediaQueryList] })
      }
    })
  })

  test('any-pointer fine keeps the buttons visible, with 44 px targets, and the keyboard works', async ({ page }) => {
    const mock = await setupCalendar(page, { events })
    await page.goto('/#calendar')
    await openDay(page, '15 December 2026')
    const edit = dayDialog(page).getByRole('button', { name: 'Edit Dentist' })
    const trash = dayDialog(page).getByRole('button', { name: 'Delete Dentist' })
    await expect(edit).toBeVisible()
    for (const box of [(await edit.boundingBox())!, (await trash.boundingBox())!]) {
      expect(box.width).toBeGreaterThanOrEqual(44)
      expect(box.height).toBeGreaterThanOrEqual(44)
    }
    await trash.focus()
    await page.keyboard.press('Enter')
    const confirm = dayDialog(page).getByRole('button', { name: 'Confirm delete Dentist' })
    await expect(confirm).toBeVisible()
    await confirm.focus()
    await page.keyboard.press('Enter')
    await expect(dayDialog(page).getByText('Dentist')).toHaveCount(0)
    expect(mock.eventDeletes).toEqual(['e1'])
  })

  test('Tab reaches the pencil and Enter opens the edit form', async ({ page }) => {
    await setupCalendar(page, { events })
    await page.goto('/#calendar')
    await openDay(page, '15 December 2026')
    const edit = dayDialog(page).getByRole('button', { name: 'Edit Dentist' })
    await dayDialog(page).getByRole('button', { name: /^Dentist,/ }).focus()
    await page.keyboard.press('Tab')
    await expect(edit).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('form', { name: 'Edit event' })).toBeVisible()
  })
})

test.describe('touch only (US2)', () => {
  test.use({ hasTouch: true, isMobile: true })

  test('no buttons in the row until the name is tapped', async ({ page }) => {
    await setupCalendar(page, { events })
    await page.goto('/#calendar')
    await openDay(page, '15 December 2026')
    await expect(dayDialog(page).getByRole('button', { name: 'Delete Dentist' })).toHaveCount(0)
    await dayDialog(page).getByRole('button', { name: /^Dentist,/ }).click()
    await expect(dayDialog(page).getByRole('button', { name: 'Delete Dentist' })).toBeVisible()
  })
})
