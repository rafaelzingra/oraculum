import { applyLanguage } from '../src/i18n/currentLanguage'
import { expect, test } from '@playwright/test'
import { normalizePurchaseDecimal, purchaseMatches } from '../src/services/purchase'

// Feature 044: estes testes rodam fora do navegador; o padrão ali é pt, e os textos esperados estão em inglês.
applyLanguage('en')

const product = { id: '00000000-0000-4000-8000-000000000001', name: 'Milk', category: 'pantry_staples', unit: 'litro' as const }
const input = {
  date: '2026-01-01',
  storeId: '00000000-0000-4000-8000-000000000002',
  items: [
    { productId: product.id, quantity: '1.5', unitPrice: '0' },
    { productId: product.id, quantity: '1.5', unitPrice: '2' },
  ],
}
const purchase = {
  id: '00000000-0000-4000-8000-000000000003',
  date: input.date,
  store: { id: input.storeId, name: 'Market' },
  items: [
    { product, quantity: '1.500', unitPrice: '2.00' },
    { product, quantity: '1.500', unitPrice: '0.00' },
  ],
  itemCount: 2,
  total: '3.00',
}

test('validates comma input without rounding or accepting other formats', () => {
  expect(normalizePurchaseDecimal(' 999999,999 ', 'quantity')).toBe('999999.999')
  expect(normalizePurchaseDecimal('0,00', 'price')).toBe('0.00')
  for (const value of ['0', '1.000', '1,0000', '-1', '1000000', '1e2', '\t1', '']) {
    expect(normalizePurchaseDecimal(value, 'quantity')).toBeNull()
  }
  for (const value of ['1,000', '-1', '1000000', '1.000,00']) {
    expect(normalizePurchaseDecimal(value, 'price')).toBeNull()
  }
})

test('matches all submitted items by decimal value and multiplicity', () => {
  expect(purchaseMatches(purchase, input)).toBe(true)
  expect(purchaseMatches({ ...purchase, items: purchase.items.slice(0, 1) }, input)).toBe(false)
  expect(purchaseMatches({ ...purchase, items: [purchase.items[0], purchase.items[0]] }, input)).toBe(false)
  expect(purchaseMatches({ ...purchase, date: '2026-01-02' }, input)).toBe(false)
})
