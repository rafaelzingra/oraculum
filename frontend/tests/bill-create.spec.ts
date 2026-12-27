import { expect, test } from '@playwright/test'
import { closeDay, dayDialog, noHorizontalScroll, openDay, setupCalendar } from './calendar-support'

const day = (page: import('@playwright/test').Page, label: string) =>
  page.getByRole('button', { name: new RegExp(`^${label}`) })

test.describe('create bill', () => {
  test('saves a bill with the selected day as default and shows it', async ({ page }) => {
    const mock = await setupCalendar(page)
    await page.goto('/#calendar')
    await openDay(page, '15 December 2026')
    await page.getByRole('button', { name: '+ Bill' }).click()
    const form = page.getByRole('form', { name: 'New bill' })
    await expect(form.getByLabel('Due day')).toHaveValue('15')
    await expect(form.getByText('Repeats every month until you delete the bill.')).toBeVisible()
    await form.getByLabel('Name').fill('  Rent ')
    expect(await noHorizontalScroll(page)).toBe(true)
    await form.getByRole('button', { name: 'Save bill' }).click()
    await expect(page.getByRole('form', { name: 'New bill' })).toHaveCount(0)
    expect(mock.billPosts).toEqual([{ name: 'Rent', dueDay: 15 }])
    await expect(dayDialog(page).getByRole('listitem')).toContainText('Rent')
    await closeDay(page)
    await expect(day(page, '15 December 2026, 1 bill')).toBeVisible()
    expect(mock.billListRequests).toBe(1)
  })

  test('invalid data shows the error and sends nothing', async ({ page }) => {
    const mock = await setupCalendar(page)
    await page.goto('/#calendar')
    await openDay(page, '13 December 2026')
    await page.getByRole('button', { name: '+ Bill' }).click()
    const form = page.getByRole('form', { name: 'New bill' })
    await form.getByRole('button', { name: 'Save bill' }).click()
    await expect(form.getByText('Enter a name.')).toBeVisible()
    await form.getByLabel('Name').fill('Rent')
    for (const value of ['0', '32', '']) {
      await form.getByLabel('Due day').fill(value)
      await form.getByRole('button', { name: 'Save bill' }).click()
      await expect(form.getByText('The due day must be from 1 to 31.')).toBeVisible()
    }
    await form.getByLabel('Name').fill('x'.repeat(100))
    await form.getByLabel('Due day').fill('5')
    await form.getByRole('button', { name: 'Save bill' }).click()
    await expect(page.getByRole('form', { name: 'New bill' })).toHaveCount(0)
    expect(mock.billPosts).toHaveLength(1)
  })

  test('limit, validation and failure keep the form open with the typed data', async ({ page }) => {
    const responses = [
      { status: 409, json: { error: 'x', code: 'BILL_LIMIT_REACHED' } },
      { status: 400, json: { error: 'x', code: 'INVALID_REQUEST' } },
      { status: 500, json: {} },
    ]
    let calls = 0
    await setupCalendar(page, {
      onBills: (route, method) => {
        if (method !== 'POST') return route.fulfill({ json: [] })
        return route.fulfill(responses[calls++])
      },
    })
    await page.goto('/#calendar')
    await openDay(page, '13 December 2026')
    await page.getByRole('button', { name: '+ Bill' }).click()
    const form = page.getByRole('form', { name: 'New bill' })
    await form.getByLabel('Name').fill('Rent')
    await form.getByRole('button', { name: 'Save bill' }).click()
    await expect(form.getByText('Bill limit reached (100)')).toBeVisible()
    await form.getByRole('button', { name: 'Save bill' }).click()
    await expect(form.getByText('Check the bill data and try again.')).toBeVisible()
    await form.getByRole('button', { name: 'Save bill' }).click()
    await expect(form.getByText('Could not save the bill. Try again.')).toBeVisible()
    await expect(form.getByLabel('Name')).toHaveValue('Rent')
    await form.getByRole('button', { name: 'Cancel' }).click()
    await expect(page.getByRole('form', { name: 'New bill' })).toHaveCount(0)
  })
})
