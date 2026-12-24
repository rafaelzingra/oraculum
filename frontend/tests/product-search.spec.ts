import { expect, test } from '@playwright/test'
import { buildIndex, normalize, searchProducts, type SearchOption } from '../src/utils/productSearch'

// Feature 075: busca local de produtos.
const options: SearchOption[] = [
  { value: '1', name: 'Leite integral' }, { value: '2', name: 'Açúcar cristal' }, { value: '3', name: 'Integral aveia' },
  { value: '4', name: 'Feijão preto' }, { value: '5', name: 'Leite desnatado' },
]
const index = buildIndex(options)

test('normalize drops accents, case and extra spaces', () => {
  expect(normalize('  AÇÚCAR   Cristal ')).toBe('acucar cristal')
})

test('empty query returns nothing', () => {
  expect(searchProducts(index, '   ')).toEqual({ results: [], hasMore: false })
})

test('finds by any word, ignoring accent and case', () => {
  expect(searchProducts(index, 'ACUCAR').results.map((o) => o.value)).toEqual(['2'])
  expect(searchProducts(index, 'integral').results.map((o) => o.value)).toEqual(['3', '1'])
  expect(searchProducts(index, 'leite int').results.map((o) => o.value)).toEqual(['1'])
  expect(searchProducts(index, 'zzz').results).toEqual([])
})

test('names starting with the text come first, then alphabetical', () => {
  expect(searchProducts(index, 'leite').results.map((o) => o.value)).toEqual(['5', '1'])
})

test('limits to 8 and reports hasMore', () => {
  const many = buildIndex(Array.from({ length: 20 }, (_, i) => ({ value: String(i), name: `Arroz ${i}` })))
  const found = searchProducts(many, 'arroz')
  expect(found.results).toHaveLength(8)
  expect(found.hasMore).toBe(true)
  expect(searchProducts(many, 'arroz 1', 8).hasMore).toBe(true)
  expect(searchProducts(many, 'arroz 19').hasMore).toBe(false)
})

test('1000 products answer under 50 ms per query', () => {
  const big = buildIndex(Array.from({ length: 1000 }, (_, i) => ({ value: String(i), name: `Produto ${i} integral` })))
  searchProducts(big, 'integral')
  // Melhor de 5 rodadas: a medida não depende de outros testes disputando a CPU.
  const times = Array.from({ length: 5 }, () => {
    const start = performance.now()
    for (let i = 0; i < 20; i += 1) searchProducts(big, 'prod int')
    return (performance.now() - start) / 20
  })
  expect(Math.min(...times)).toBeLessThan(50)
})
