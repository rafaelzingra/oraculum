import { expect, test, type Page } from '@playwright/test'
import { closeDay, noHorizontalScroll, openDay, setupCalendar, type MockEvent } from './calendar-support'

const day = (page: Page, label: string) => page.getByRole('button', { name: new RegExp(`^${label}`) })
const dayPanel = (page: Page) => page.getByRole('dialog')
const dentist: MockEvent = {
  id: 'e1', title: 'Dentist', allDay: false, start: '2026-12-15T10:00:00-03:00', end: '2026-12-15T11:00:00-03:00',
}

test.describe('bills on the calendar', () => {
  test('marks the days, lists the bill with the Bill label and keeps events', async ({ page }) => {
    const mock = await setupCalendar(page, {
      bills: [{ id: 'b1', name: 'Rent', dueDay: 15 }, { id: 'b2', name: 'Water', dueDay: 5 }],
      events: { '2026-11-29': [dentist] },
    })
    await page.goto('/#calendar')
    await expect(day(page, '15 December 2026, 1 event, 1 bill')).toBeVisible()
    await expect(day(page, '5 December 2026, 1 bill')).toBeVisible()
    await expect(day(page, '16 December 2026$')).toBeVisible()
    await openDay(page, '15 December 2026')
    const items = dayPanel(page).getByRole('listitem')
    await expect(items).toHaveCount(2)
    await expect(items.filter({ hasText: 'Rent' })).toContainText('Bill')
    await expect(items.filter({ hasText: 'Dentist' })).toContainText('10:00 - 11:00')
    await closeDay(page)
    await openDay(page, '16 December 2026')
    await expect(page.getByText('No events on this day.')).toBeVisible()
    expect(await noHorizontalScroll(page)).toBe(true)
    expect(mock.billListRequests).toBe(1)
  })

  test('a bill on day 31 falls on the last day of shorter months and shows on neighbour days', async ({ page }) => {
    const mock = await setupCalendar(page, { bills: [{ id: 'b1', name: 'Card', dueDay: 31 }] })
    await page.goto('/#calendar')
    // A grade de dezembro de 2026 toca 29 e 30 de novembro: a conta cai no dia 30, último dia desse mês.
    await expect(day(page, '31 December 2026, 1 bill')).toBeVisible()
    await expect(day(page, '30 November 2026, 1 bill')).toBeVisible()
    await expect(day(page, '29 November 2026$')).toBeVisible()
    await page.getByRole('button', { name: 'Next month' }).click()
    await page.getByRole('button', { name: 'Next month' }).click()
    await expect(page.getByRole('heading', { name: 'February 2027', exact: true })).toBeVisible()
    await expect(day(page, '28 February 2027, 1 bill')).toBeVisible()
    await expect(day(page, '31 January 2027, 1 bill')).toBeVisible()
    // Sem chamada à lista de contas ao trocar de mês (SC-003).
    expect(mock.billListRequests).toBe(1)
  })

  test('bills stay visible when the events fail', async ({ page }) => {
    await setupCalendar(page, {
      bills: [{ id: 'b1', name: 'Rent', dueDay: 13 }],
      onEvents: (route) => route.fulfill({ status: 500, json: {} }),
    })
    await page.goto('/#calendar')
    await expect(page.getByText('Could not load events. Try again.')).toBeVisible()
    await openDay(page, '13 December 2026')
    await expect(dayPanel(page).getByRole('listitem')).toContainText('Rent')
    await expect(day(page, '13 December 2026, 1 bill')).toBeVisible()
  })

  test('a failed bill list shows the error and Try again rereads only the list', async ({ page }) => {
    let calls = 0
    const mock = await setupCalendar(page, {
      events: { '2026-11-29': [dentist] },
      onBills: (route) => {
        calls += 1
        return calls === 1 ? route.fulfill({ status: 500, json: {} })
          : route.fulfill({ json: [{ id: 'b1', name: 'Rent', dueDay: 15 }] })
      },
    })
    await page.goto('/#calendar')
    const section = page.getByRole('region', { name: 'Bills' })
    await expect(section.getByText('Could not load bills.')).toBeVisible()
    await expect(day(page, '15 December 2026, 1 event')).toBeVisible()
    await section.getByRole('button', { name: 'Try again' }).click()
    await expect(day(page, '15 December 2026, 1 event, 1 bill')).toBeVisible()
    await expect(section.getByText('Could not load bills.')).toHaveCount(0)
    expect(mock.eventRequests).toHaveLength(1)
    expect(mock.billListRequests).toBe(2)
  })
})
