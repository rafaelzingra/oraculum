import { applyLanguage } from '../src/i18n/currentLanguage'
import { expect, test } from '@playwright/test'
import { equivalentUnit, pendingReason, receiptItemTotalInput, type PendingContext } from '../src/services/receipt'

// Feature 044: estes testes rodam fora do navegador; o padrão ali é pt, e os textos esperados estão em inglês.
applyLanguage('en')

// Unitários da unidade total da 035 (Solutions, Unidade): sem `page`.

// Feature 087: total do item para unidade diferente.
test.describe('receiptItemTotalInput', () => {
  test('multiplies with two decimals and a decimal comma', () => {
    expect(receiptItemTotalInput('1.2345', '5.99')).toBe('7,39')
    expect(receiptItemTotalInput('2', '18.4567')).toBe('36,91')
    expect(receiptItemTotalInput('3', '4')).toBe('12,00')
    expect(receiptItemTotalInput('0.5', '0.01')).toBe('0,01')
    expect(receiptItemTotalInput('1', '1024.9')).toBe('1024,90')
    expect(receiptItemTotalInput('1.005', '1')).toBe('1,01')
  })

  test('returns null for invalid values', () => {
    expect(receiptItemTotalInput('', '5.99')).toBeNull()
    expect(receiptItemTotalInput('1,5', '5.99')).toBeNull()
    expect(receiptItemTotalInput('abc', '1')).toBeNull()
    expect(receiptItemTotalInput('1', '-2')).toBeNull()
  })
})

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

// Feature 080: motivo da pendência de cada linha, na ordem fixa do Solutions.
test.describe('pendingReason', () => {
  const line = { productRef: 'p:1', quantityInput: '1', priceInput: '2,50', unit: 'UN' }
  const ctx = (patch: Partial<PendingContext> = {}): PendingContext => ({
    unitOf: (ref) => (ref === '' ? null : 'unidade'), ownedAuto: null, nameTaken: () => false, ...patch,
  })
  const auto = { key: 'auto-1', name: 'Arroz', category: 'pantry_staples', unit: 'unidade' }

  test('ready line has no reason', () => {
    expect(pendingReason(line, ctx())).toEqual({ reason: null, blocking: false })
  })
  test('no product blocks and wins over invalid values', () => {
    expect(pendingReason({ ...line, productRef: '', quantityInput: '' }, ctx())).toEqual({ reason: 'receipt.reason_no_product', blocking: true })
  })
  test('empty or invalid quantity or price blocks', () => {
    expect(pendingReason({ ...line, quantityInput: '' }, ctx()).reason).toBe('receipt.reason_values')
    expect(pendingReason({ ...line, priceInput: '1,234' }, ctx())).toEqual({ reason: 'receipt.reason_values', blocking: true })
  })
  test('invalid or repeated new product name blocks, only for the owner line', () => {
    expect(pendingReason(line, ctx({ ownedAuto: { ...auto, name: 'A' } }))).toEqual({ reason: 'receipt.reason_name', blocking: true })
    expect(pendingReason(line, ctx({ ownedAuto: auto, nameTaken: () => true }))).toEqual({ reason: 'receipt.reason_name', blocking: true })
    expect(pendingReason(line, ctx({ ownedAuto: null, nameTaken: () => true }))).toEqual({ reason: null, blocking: false })
  })
  test('unit without equivalence only highlights', () => {
    expect(pendingReason({ ...line, unit: 'KG' }, ctx())).toEqual({ reason: 'receipt.reason_unit', blocking: false })
  })
  test('new product in Other only highlights', () => {
    expect(pendingReason(line, ctx({ ownedAuto: { ...auto, category: 'other' } }))).toEqual({ reason: 'receipt.reason_category', blocking: false })
  })
})
