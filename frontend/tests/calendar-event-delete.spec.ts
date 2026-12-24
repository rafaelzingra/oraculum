import { expect, test } from '@playwright/test'
import { noHorizontalScroll, openDay, openEvent, setupCalendar, type MockEvent } from './calendar-support'

const dentist: MockEvent = { id: 'evt_1', title: 'Dentist', allDay: false, start: '2026-12-13T10:00:00-03:00',
  end: '2026-12-13T11:00:00-03:00', description: '', done: false }
const trip: MockEvent = { id: 'abc_20261214', title: 'Trip', allDay: true, start: '2026-12-14', end: '2026-12-17' }

test.describe('delete event', () => {
  test('only one item asks for confirmation at a time', async ({ page }) => {
    const second: MockEvent = { id: 'evt_2', title: 'Lunch', allDay: false, start: '2026-12-13T12:00:00-03:00',
      end: '2026-12-13T13:00:00-03:00' }
    await setupCalendar(page, { events: { '2026-11-29': [dentist, second] } })
    await page.goto('/#calendar')
    await openDay(page, '13 December 2026')
    await openEvent(page, 'Dentist')
    await openEvent(page, 'Lunch')
    await page.getByRole('button', { name: 'Delete Dentist' }).click()
    await expect(page.getByRole('button', { name: 'Confirm delete Dentist' })).toBeVisible()
    await page.getByRole('button', { name: 'Delete Lunch' }).click()
    await expect(page.getByRole('button', { name: 'Confirm delete Lunch' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Confirm delete Dentist' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Delete Dentist' })).toBeVisible()
  })

  test('Keep cancels the confirmation and sends nothing', async ({ page }) => {
    const mock = await setupCalendar(page, { events: { '2026-11-29': [dentist] } })
    await page.goto('/#calendar')
    await openDay(page, '13 December 2026')
    await openEvent(page, 'Dentist')
    await page.getByRole('button', { name: 'Delete Dentist' }).click()
    await expect(page.getByRole('button', { name: 'Confirm delete Dentist' })).toBeVisible()
    await page.getByRole('button', { name: 'Keep' }).click()
    await expect(page.getByRole('button', { name: 'Confirm delete Dentist' })).toHaveCount(0)
    await expect(page.getByRole('dialog').getByText('Dentist')).toBeVisible()
    expect(mock.eventDeletes).toEqual([])
  })

  test('confirming removes the event from the list and the grid without reading events again', async ({ page }) => {
    const mock = await setupCalendar(page, { events: { '2026-11-29': [dentist] } })
    await page.goto('/#calendar')
    await openDay(page, '13 December 2026')
    await openEvent(page, 'Dentist')
    expect(await noHorizontalScroll(page)).toBe(true)
    const box = await page.getByRole('button', { name: 'Delete Dentist' }).boundingBox()
    expect(box?.height).toBeGreaterThanOrEqual(44)
    await page.getByRole('button', { name: 'Delete Dentist' }).click()
    for (const name of ['Confirm delete Dentist', 'Keep']) {
      const target = await page.getByRole('button', { name, exact: true }).boundingBox()
      expect(target?.height, name).toBeGreaterThanOrEqual(44)
      expect(target?.width, name).toBeGreaterThanOrEqual(44)
    }
    expect(await noHorizontalScroll(page)).toBe(true)
    await page.getByRole('button', { name: 'Confirm delete Dentist' }).click()
    await expect(page.getByText('No events on this day.')).toBeVisible()
    await expect(page.getByRole('button', { name: /^13 December 2026$/ })).toBeVisible()
    expect(mock.eventDeletes).toEqual(['evt_1'])
    expect(mock.eventRequests).toHaveLength(1)
  })

  test('a read in flight when the event is deleted does not bring it back', async ({ page }) => {
    let release: () => void = () => {}
    const held = new Promise<void>((resolve) => { release = resolve })
    await setupCalendar(page, {
      onEvents: async (route, count) => {
        if (count > 1) await held
        await route.fulfill({ json: [dentist] })
      },
    })
    await page.goto('/#calendar')
    await openDay(page, '13 December 2026')
    await openEvent(page, 'Dentist')
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
    await page.getByRole('button', { name: 'Delete Dentist' }).click()
    await page.getByRole('button', { name: 'Confirm delete Dentist' }).click()
    await expect(page.getByText('No events on this day.')).toBeVisible()
    const reread = page.waitForResponse((response) => response.url().includes('/calendar/events'))
    release()
    await reread
    await expect(page.getByText('No events on this day.')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Delete Dentist' })).toHaveCount(0)
  })

  test('a multi-day event disappears from every day', async ({ page }) => {
    await setupCalendar(page, { events: { '2026-11-29': [trip] } })
    await page.goto('/#calendar')
    await openDay(page, '14 December 2026')
    await openEvent(page, 'Trip')
    await page.getByRole('button', { name: 'Delete Trip' }).click()
    await page.getByRole('button', { name: 'Confirm delete Trip' }).click()
    await expect(page.getByText('No events on this day.')).toBeVisible()
    await page.keyboard.press('Escape')
    for (const day of [14, 15, 16]) {
      await expect(page.getByRole('button', { name: new RegExp(`^${day} December 2026$`) })).toBeVisible()
    }
  })

  test('the event id is sent encoded to the delete route', async ({ page }) => {
    const mock = await setupCalendar(page, { events: { '2026-11-29': [{ ...dentist, id: 'a_20261213T130000Z' }] } })
    await page.goto('/#calendar')
    await openDay(page, '13 December 2026')
    await openEvent(page, 'Dentist')
    await page.getByRole('button', { name: 'Delete Dentist' }).click()
    await page.getByRole('button', { name: 'Confirm delete Dentist' }).click()
    await expect(page.getByText('No events on this day.')).toBeVisible()
    expect(mock.eventDeletes).toEqual(['a_20261213T130000Z'])
  })
})
