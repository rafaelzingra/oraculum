import { applyLanguage } from '../src/i18n/currentLanguage'
import { expect, test } from '@playwright/test'
import { shoppingRoute } from '../src/shoppingRoute'

// Feature 044: estes testes rodam fora do navegador; o padrão ali é pt, e os textos esperados estão em inglês.
applyLanguage('en')

test('shoppingRoute maps the Shopping addresses to sections', () => {
  expect(shoppingRoute('#shopping-list')).toBe('menu')
  for (const section of ['list', 'receipt', 'manual', 'history']) {
    expect(shoppingRoute(`#shopping-list/${section}`)).toBe(section)
  }
})

test('shoppingRoute shows the menu for unknown sections and null outside Shopping', () => {
  expect(shoppingRoute('#shopping-list/products')).toBe('menu')
  expect(shoppingRoute('#shopping-list/unknown')).toBe('menu')
  expect(shoppingRoute('#shopping-list/')).toBe('menu')
  expect(shoppingRoute('#shopping-list/constructor')).toBe('menu')
  expect(shoppingRoute('#pantry')).toBeNull()
  expect(shoppingRoute('')).toBeNull()
  expect(shoppingRoute('#shopping-listing')).toBeNull()
})
