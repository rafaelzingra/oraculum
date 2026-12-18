import { applyLanguage } from '../src/i18n/currentLanguage'
import { expect, test } from '@playwright/test'
import { equivalentUnit } from '../src/services/receipt'

// Feature 044: estes testes rodam fora do navegador; o padrão ali é pt, e os textos esperados estão em inglês.
applyLanguage('en')

// Unitários da unidade total da 035 (Solutions, Unidade): sem `page`.

test.describe('equivalentUnit', () => {
  const table: Array<[string[], string]> = [
    [['UN', 'UND', 'UNID', 'PC', 'PCT', 'CX', 'FD', 'DZ'], 'unidade'],
    [['KG', 'KGS'], 'quilograma'],
    [['G', 'GR'], 'grama'],
    [['L', 'LT', 'LTS'], 'litro'],
    [['ML'], 'mililitro'],
  ]
  for (const [codes, unit] of table) {
    for (const code of codes) {
      test(`${code} is ${unit}`, () => expect(equivalentUnit(code)).toBe(unit))
    }
  }

  test('ignores case and surrounding spaces', () => {
    expect(equivalentUnit(' kg ')).toBe('quilograma')
    expect(equivalentUnit('lt')).toBe('litro')
  })

  test('falls back to unidade for unknown and empty codes', () => {
    expect(equivalentUnit('XYZ')).toBe('unidade')
    expect(equivalentUnit('')).toBe('unidade')
  })
})
