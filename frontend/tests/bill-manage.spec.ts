import { expect, test, type Page } from '@playwright/test'
import { noHorizontalScroll, openBills, openDay, openEvent, setupCalendar } from './calendar-support'

const section = (page: Page) => page.getByRole('region', { name: 'Bills' })
const bills = [{ id: 'b1', name: 'Rent', dueDay: 5 }, { id: 'b2', name: 'Water', dueDay: 31 }]

test.describe('bills section', () => {
  test('shows the empty state', async ({ page }) => {
    await setupCalendar(page)
    await page.goto('/#calendar')
    await openBills(page)
    await expect(section(page).getByText('No bills yet.')).toBeVisible()
  })

  test('lists the bills with the due day', async ({ page }) => {
    await setupCalendar(page, { bills })
    await page.goto('/#calendar')
    await openBills(page)
    await expect(section(page).getByRole('listitem')).toHaveCount(2)
    await expect(section(page).getByRole('listitem').nth(0)).toContainText('Due every month on day 5')
    await expect(section(page).getByRole('listitem').nth(1)).toContainText('Due every month on day 31')
    expect(await noHorizontalScroll(page)).toBe(true)
    for (const button of await section(page).getByRole('button').all()) {
      expect((await button.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(44)
    }
  })

  test('delete asks for confirmation and removes the bill', async ({ page }) => {
    const mock = await setupCalendar(page, { bills })
    await page.goto('/#calendar')
    await openBills(page)
    await section(page).getByRole('button', { name: 'Delete Rent' }).click()
    await section(page).getByRole('button', { name: 'Keep' }).click()
    expect(mock.billDeletes).toEqual([])
    await expect(section(page).getByRole('listitem')).toHaveCount(2)
    await section(page).getByRole('button', { name: 'Delete Rent' }).click()
    await section(page).getByRole('button', { name: 'Confirm delete Rent' }).click()
    await expect(section(page).getByRole('listitem')).toHaveCount(1)
    expect(mock.billDeletes).toEqual(['b1'])
    await expect(page.getByRole('button', { name: /^5 December 2026, 1 bill/ })).toHaveCount(0)
  })

  test('a failed delete keeps the bill with a message', async ({ page }) => {
    await setupCalendar(page, {
      bills,
      onBills: (route, method) => (method === 'DELETE' ? route.fulfill({ status: 500, json: {} })
        : route.fulfill({ json: bills })),
    })
    await page.goto('/#calendar')
    await openBills(page)
    await section(page).getByRole('button', { name: 'Delete Rent' }).click()
    await section(page).getByRole('button', { name: 'Confirm delete Rent' }).click()
    await expect(section(page).getByText('Could not delete the bill. Try again.')).toBeVisible()
    await expect(section(page).getByRole('listitem')).toHaveCount(2)
  })

  test('edit sends PUT and updates the list and the grid', async ({ page }) => {
    const mock = await setupCalendar(page, { bills })
    await page.goto('/#calendar')
    await openBills(page)
    await section(page).getByRole('button', { name: 'Edit Rent' }).click()
    const form = page.getByRole('form', { name: 'Edit bill' })
    await expect(form.getByLabel('Name')).toHaveValue('Rent')
    await expect(form.getByLabel('Due day')).toHaveValue('5')
    await form.getByLabel('Name').fill('Mortgage')
    await form.getByLabel('Due day').fill('10')
    await form.getByRole('button', { name: 'Save bill' }).click()
    await expect(page.getByRole('form', { name: 'Edit bill' })).toHaveCount(0)
    expect(mock.billPuts).toEqual([{ id: 'b1', body: { name: 'Mortgage', dueDay: 10 } }])
    await expect(section(page).getByRole('listitem').nth(0)).toContainText('Mortgage')
    await expect(section(page).getByRole('listitem').nth(0)).toContainText('Due every month on day 10')
    await expect(page.getByRole('button', { name: /^10 December 2026, 1 bill/ })).toBeVisible()
    await expect(page.getByRole('button', { name: /^5 December 2026$/ })).toBeVisible()
    expect(mock.billListRequests).toBe(1)
  })

  test('edit shows 400 and 404 errors', async ({ page }) => {
    const responses = [{ status: 400, json: { code: 'INVALID_REQUEST' } }, { status: 404, json: { code: 'BILL_NOT_FOUND' } }]
    let calls = 0
    await setupCalendar(page, {
      bills,
      onBills: (route, method) => (method === 'PUT' ? route.fulfill(responses[calls++]) : route.fulfill({ json: bills })),
    })
    await page.goto('/#calendar')
    await openBills(page)
    await section(page).getByRole('button', { name: 'Edit Rent' }).click()
    const form = page.getByRole('form', { name: 'Edit bill' })
    await form.getByRole('button', { name: 'Save bill' }).click()
    await expect(form.getByText('Check the bill data and try again.')).toBeVisible()
    await form.getByRole('button', { name: 'Save bill' }).click()
    await expect(form.getByText('This bill no longer exists.')).toBeVisible()
    await expect(section(page).getByRole('listitem')).toHaveCount(1)
  })
})

test.describe('compact cards and icon buttons (048)', () => {
  const dentist = { id: 'evt_1', title: 'Dentist', allDay: false, start: '2026-12-13T10:00:00-03:00', end: '2026-12-13T11:00:00-03:00', description: '', done: false }

  test('a bill shows a pencil and an X with accessible names; X asks, Keep cancels', async ({ page }) => {
    const mock = await setupCalendar(page, { bills })
    await page.goto('/#calendar')
    await openBills(page)
    const edit = section(page).getByRole('button', { name: 'Edit Rent' })
    const remove = section(page).getByRole('button', { name: 'Delete Rent' })
    for (const button of [edit, remove]) {
      await expect(button.locator('svg')).toHaveCount(1)
      await expect(button).toHaveText('')
      const box = (await button.boundingBox())!
      expect(box.width).toBeGreaterThanOrEqual(44)
      expect(box.height).toBeGreaterThanOrEqual(44)
    }
    await remove.click()
    await expect(section(page).getByRole('button', { name: 'Confirm delete Rent' })).toBeVisible()
    await section(page).getByRole('button', { name: 'Keep' }).click()
    await expect(section(page).getByRole('button', { name: 'Delete Rent' })).toBeVisible()
    expect(mock.billDeletes).toEqual([])
  })

  test('bill and event cards are shorter and with less padding than the baseline', async ({ page }) => {
    await setupCalendar(page, { bills, events: { '2026-11-29': [dentist] } })
    await page.goto('/#calendar')
    await openBills(page)
    const cards = page.locator('.calendar-event')
    await openDay(page, '13 December 2026')
    await openEvent(page, 'Dentist')
    await expect(cards.first()).toBeVisible()
    const measure = () => cards.evaluateAll((elements) => elements.map((element) => {
      const style = getComputedStyle(element)
      return { height: element.getBoundingClientRect().height, padding: parseFloat(style.paddingTop), gap: parseFloat(style.rowGap) || 0 }
    }))
    const after = await measure()
    await page.addStyleTag({ content: '.calendar-event { gap: .1rem !important; padding: .6rem .75rem !important; }' })
    const before = await measure()
    expect(after.length).toBe(before.length)
    after.forEach((card, index) => {
      expect(card.padding).toBeLessThan(before[index].padding)
      expect(card.height).toBeLessThan(before[index].height)
    })
    await expect(page.getByRole('button', { name: 'Delete Dentist' })).toBeVisible()
    expect((await page.getByRole('button', { name: 'Delete Dentist' }).boundingBox())!.height).toBeGreaterThanOrEqual(44)
  })
})
