import { applyLanguage } from '../src/i18n/currentLanguage'
import { expect, test } from '@playwright/test'
import { billDay, billsByDay } from '../src/services/calendarDates'

// Feature 044: estes testes rodam fora do navegador; o padrão ali é pt, e os textos esperados estão em inglês.
applyLanguage('en')

const lastDays = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]

test.describe('billDay (SC-002)', () => {
  test('days 28 to 31 fall on the last day of every month', () => {
    for (const [index, last] of lastDays.entries()) {
      for (const dueDay of [28, 29, 30, 31]) {
        const leap = index === 1 ? 28 : last
        expect(billDay(2027, index, dueDay)).toBe(Math.min(dueDay, leap))
      }
    }
  })

  test('February depends on the leap year', () => {
    expect(billDay(2028, 1, 31)).toBe(29)
    expect(billDay(2028, 1, 29)).toBe(29)
    expect(billDay(2027, 1, 29)).toBe(28)
    expect(billDay(2027, 1, 31)).toBe(28)
    expect(billDay(2100, 1, 30)).toBe(28)
    expect(billDay(2000, 1, 30)).toBe(29)
  })

  test('days up to 28 never move', () => {
    for (let month = 0; month < 12; month += 1) expect(billDay(2027, month, 28)).toBe(28)
    expect(billDay(2027, 5, 1)).toBe(1)
  })

  test('the grid map uses each day own month', () => {
    const days = ['2027-01-30', '2027-01-31', '2027-02-01', '2027-02-27', '2027-02-28', '2027-03-01']
    const map = billsByDay(days, [{ id: 'a', name: 'Rent', dueDay: 31 }, { id: 'b', name: 'Water', dueDay: 30 }])
    expect([...map.keys()]).toEqual(['2027-01-30', '2027-01-31', '2027-02-28'])
    expect(map.get('2027-02-28')?.map((bill) => bill.name)).toEqual(['Rent', 'Water'])
  })
})
