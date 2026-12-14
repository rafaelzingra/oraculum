import { expect, test } from '@playwright/test'
import { clampPage, matchesQuery, PAGE_SIZE, pageCountOf, slicePage } from '../src/pagination'
import { disambiguate, productLabel, purchaseLabel } from '../src/labels'

test('pagination helpers clamp and slice pages', () => {
  expect(PAGE_SIZE).toBe(20)
  expect(pageCountOf(0)).toBe(1)
  expect(pageCountOf(20)).toBe(1)
  expect(pageCountOf(21)).toBe(2)
  expect(clampPage(0, 50)).toBe(1)
  expect(clampPage(9, 50)).toBe(3)
  expect(clampPage(2, 0)).toBe(1)
  const items = Array.from({ length: 45 }, (_, index) => index)
  expect(slicePage(items, 1)).toHaveLength(20)
  expect(slicePage(items, 3)).toEqual([40, 41, 42, 43, 44])
  expect(slicePage(items, 9)).toEqual([40, 41, 42, 43, 44])
  expect(slicePage([], 1)).toEqual([])
})

test('matchesQuery ignores accents, case and surrounding spaces', () => {
  expect(matchesQuery('Pão Francês', 'pao')).toBe(true)
  expect(matchesQuery('Pão Francês', ' FRANCES ')).toBe(true)
  expect(matchesQuery('Arroz', '')).toBe(true)
  expect(matchesQuery('Arroz', 'feijao')).toBe(false)
})

test('labels never include IDs', () => {
  const product = { id: 'p-1', name: 'Arroz', category: 'GRAINS', unit: 'kg' } as never
  expect(productLabel(product)).not.toContain('p-1')
  expect(productLabel(product)).toContain('Arroz')
  const purchase = { id: 'x', date: '2026-01-02', store: { id: 's', name: 'Mercado' }, total: '10.50' } as never
  expect(purchaseLabel(purchase)).toBe('2026-01-02 — Mercado — R$ 10,50')
  const stores = [{ id: 'a', name: 'Loja' }, { id: 'b', name: 'Loja' }, { id: 'c', name: 'Outra' }]
  expect(disambiguate(stores, stores[0])).toBe('Loja (1 de 2)')
  expect(disambiguate(stores, stores[1])).toBe('Loja (2 de 2)')
  expect(disambiguate(stores, stores[2])).toBe('Outra')
})
