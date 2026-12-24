import { expect, test } from '@playwright/test'
import { closeDay, dayButton, dayDialog, noHorizontalScroll, openDay, setupCalendar } from './calendar-support'

test.describe('day window (057)', () => {
  test('page has no day card and no loose form; tapping a day opens a labelled modal dialog', async ({ page }) => {
    await setupCalendar(page)
    await page.goto('/#calendar')
    await expect(page.locator('.calendar-day-panel')).toHaveCount(0)
    await expect(page.getByRole('form')).toHaveCount(0)
    await expect(dayDialog(page)).toHaveCount(0)
    await openDay(page, '15 December 2026')
    await expect(dayDialog(page)).toHaveAttribute('aria-modal', 'true')
    await expect(dayDialog(page).getByRole('heading', { name: '15 December 2026', exact: true })).toBeFocused()
    await expect(page.getByText('No events on this day.')).toBeVisible()
    expect(await noHorizontalScroll(page)).toBe(true)
  })

  test('Esc, the X and a tap outside close it and return focus to the day button', async ({ page }) => {
    await setupCalendar(page)
    await page.goto('/#calendar')
    await openDay(page, '15 December 2026')
    await page.keyboard.press('Escape')
    await expect(dayDialog(page)).toHaveCount(0)
    await expect(dayButton(page, '15 December 2026')).toBeFocused()

    await openDay(page, '16 December 2026')
    await dayDialog(page).getByRole('button', { name: 'Close' }).click()
    await expect(dayDialog(page)).toHaveCount(0)
    await expect(dayButton(page, '16 December 2026')).toBeFocused()

    await openDay(page, '17 December 2026')
    await page.mouse.click(180, 20)
    await expect(dayDialog(page)).toHaveCount(0)
  })

  test('the phone back button closes the window and keeps the page', async ({ page }) => {
    await setupCalendar(page)
    await page.goto('/#calendar')
    await openDay(page, '15 December 2026')
    await page.goBack()
    await expect(dayDialog(page)).toHaveCount(0)
    await expect(page).toHaveURL(/#calendar$/)
    await expect(page.getByRole('heading', { name: 'December 2026', exact: true })).toBeVisible()
    await openDay(page, '15 December 2026')
    await closeDay(page)
    await expect(page).toHaveURL(/#calendar$/)
    await expect(page.getByRole('heading', { name: 'December 2026', exact: true })).toBeVisible()
  })

  test('Tab and Shift+Tab stay inside the window and the page does not scroll behind it', async ({ page }) => {
    await setupCalendar(page)
    await page.goto('/#calendar')
    await openDay(page, '15 December 2026')
    expect(await page.evaluate(() => document.body.style.overflow)).toBe('hidden')
    for (let i = 0; i < 8; i += 1) {
      await page.keyboard.press('Tab')
      expect(await page.evaluate(() => !!document.activeElement?.closest('[role="dialog"]'))).toBe(true)
    }
    for (let i = 0; i < 8; i += 1) {
      await page.keyboard.press('Shift+Tab')
      expect(await page.evaluate(() => !!document.activeElement?.closest('[role="dialog"]'))).toBe(true)
    }
    await closeDay(page)
    expect(await page.evaluate(() => document.body.style.overflow)).toBe('')
  })

  test('is a bottom sheet on a phone and centred up to 480 px on a wide screen', async ({ page }) => {
    await setupCalendar(page)
    await page.goto('/#calendar')
    await openDay(page, '15 December 2026')
    let box = await dayDialog(page).boundingBox()
    expect(box).not.toBeNull()
    expect(Math.round(box!.y + box!.height)).toBe(740)
    await closeDay(page)
    await page.setViewportSize({ width: 1024, height: 800 })
    await openDay(page, '15 December 2026')
    box = await dayDialog(page).boundingBox()
    expect(box!.width).toBeLessThanOrEqual(480)
    expect(Math.abs(box!.x + box!.width / 2 - 512)).toBeLessThan(2)
    expect(box!.y + box!.height).toBeLessThan(800)
  })
})

test('add buttons are small and sit below the day list, and stay reachable when the list scrolls', async ({ page }) => {
  const many = Array.from({ length: 14 }, (_, index) => (
    { id: `e${index}`, title: `Event ${index}`, allDay: true, start: '2026-12-15', end: '2026-12-16' }
  ))
  await setupCalendar(page, {
    events: { '2026-11-29': [{ id: 'one', title: 'Dentist', allDay: true, start: '2026-12-14', end: '2026-12-15' }, ...many] },
    special: { '2026-11-29': [{ date: '2026-12-14', kind: 'BIRTHDAY', title: 'Ana' }] },
  })
  await page.goto('/#calendar')

  await openDay(page, '14 December 2026')
  const row = dayDialog(page).getByRole('listitem').filter({ hasText: 'Ana' })
  const name = (await row.locator('strong').boundingBox())!
  const allDay = (await row.getByText('All day').boundingBox())!
  // O "All day" fica acima do nome, como o horário do compromisso (066).
  expect(allDay.y + allDay.height).toBeLessThanOrEqual(name.y + 2)
  const last = (await dayDialog(page).getByRole('listitem').last().boundingBox())!
  for (const label of ['+ Event', '+ Bill']) {
    const button = (await dayDialog(page).getByRole('button', { name: label }).boundingBox())!
    expect(button.y).toBeGreaterThanOrEqual(last.y + last.height)
    expect(button.width).toBeLessThan(120)
    expect(button.height).toBeGreaterThanOrEqual(44)
  }
  await closeDay(page)

  await openDay(page, '15 December 2026')
  await expect(dayDialog(page).getByRole('button', { name: '+ Event' })).toBeInViewport({ ratio: 0.99 })
})
