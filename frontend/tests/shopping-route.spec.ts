import { expect, test } from '@playwright/test'
import { shoppingRoute } from '../src/shoppingRoute'

test('shoppingRoute maps the Shopping addresses to sections', () => {
  expect(shoppingRoute('#shopping-list')).toBe('menu')
  for (const section of ['list', 'receipt', 'products', 'manual', 'history']) {
    expect(shoppingRoute(`#shopping-list/${section}`)).toBe(section)
  }
})

test('shoppingRoute shows the menu for unknown sections and null outside Shopping', () => {
  expect(shoppingRoute('#shopping-list/unknown')).toBe('menu')
  expect(shoppingRoute('#shopping-list/')).toBe('menu')
  expect(shoppingRoute('#shopping-list/constructor')).toBe('menu')
  expect(shoppingRoute('#pantry')).toBeNull()
  expect(shoppingRoute('')).toBeNull()
  expect(shoppingRoute('#shopping-listing')).toBeNull()
})
