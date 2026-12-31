import { expect, test } from '@playwright/test'
import { canQuickAdd, initialCategory } from '../src/utils/quickProduct'

// Feature 088: unitários das funções puras, sem navegador.

const options = [{ value: '1', name: 'Pão Francês' }, { value: '2', name: 'Leite' }]

test.describe('canQuickAdd', () => {
  test('accepts a new name between 2 and 50 characters', () => {
    expect(canQuickAdd('Tomate', options)).toBe(true)
    expect(canQuickAdd('  ab  ', options)).toBe(true)
    expect(canQuickAdd('x'.repeat(50), options)).toBe(true)
  })

  test('rejects short, long and empty names', () => {
    expect(canQuickAdd('', options)).toBe(false)
    expect(canQuickAdd(' a ', options)).toBe(false)
    expect(canQuickAdd('x'.repeat(51), options)).toBe(false)
  })

  test('rejects a name equal to a product ignoring case, accents and spaces', () => {
    expect(canQuickAdd('pao   frances', options)).toBe(false)
    expect(canQuickAdd('LEITE', options)).toBe(false)
    expect(canQuickAdd('Leite integral', options)).toBe(true)
    expect(canQuickAdd('Tomate', [])).toBe(true)
  })
})

test.describe('initialCategory', () => {
  test('uses the receipt dictionary and falls back to other', () => {
    expect(initialCategory('Tomate')).toBe('produce')
    expect(initialCategory('Zzzz qqqq')).toBe('other')
  })
})
