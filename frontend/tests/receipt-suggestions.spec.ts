import { applyLanguage } from '../src/i18n/currentLanguage'
import { expect, test } from '@playwright/test'
import {
  nameKey, significantWords, similarProducts, suggestCategory, suggestProductName, type SimilarCandidate,
} from '../src/services/receiptSuggestions'

// Feature 044: estes testes rodam fora do navegador; o padrão ali é pt, e os textos esperados estão em inglês.
applyLanguage('en')

// Unitários do módulo de sugestões da 034 (Solutions, Validação): sem `page`, não abrem navegador.

function existing(name: string, category = 'other', ref = `p:${name}`): SimilarCandidate {
  return { ref, name, category, unit: 'unidade', kind: 'existing' }
}

function created(name: string, category = 'other', ref = `n:${name}`): SimilarCandidate {
  return { ref, name, category, unit: 'unidade', kind: 'new' }
}

test.describe('suggestProductName', () => {
  test('keeps only the first letter upper case and words with digits as on the receipt', () => {
    expect(suggestProductName('LEITE UHT INTEGRAL PIRACANJUBA 1L')).toBe('Leite uht integral piracanjuba 1L')
    expect(suggestProductName('LTE INT PIRACANJ 1L')).toBe('Lte int piracanj 1L')
    expect(suggestProductName('AÇÚCAR REFINADO 1KG')).toBe('Açúcar refinado 1KG')
    expect(suggestProductName('1L LEITE')).toBe('1L leite')
  })

  test('collapses spaces', () => {
    expect(suggestProductName('  ARROZ \u00a0 TIPO   1  ')).toBe('Arroz tipo 1')
  })

  test('cuts at the last whole word within 50 characters', () => {
    const description = 'SABAO EM PO LIQUIDO CONCENTRADO PERFUME FLORES DO CAMPO 3L REFIL'
    const name = suggestProductName(description)
    expect(name).toBe('Sabao em po liquido concentrado perfume flores do')
    expect([...name].length).toBeLessThanOrEqual(50)
    expect(suggestProductName('A'.repeat(50) + ' B')).toBe('A' + 'a'.repeat(49))
  })

  test('cuts a first word longer than 50 characters instead of suggesting nothing', () => {
    expect([...suggestProductName('X'.repeat(70))].length).toBe(50)
  })
})

test.describe('significantWords', () => {
  test('ignores accents, case and separators', () => {
    expect([...significantWords('Feijão-preto.CARIOCA')]).toEqual(['FEIJAO', 'PRETO', 'CARIOCA'])
  })

  test('drops words with digits, words shorter than 3 characters and repetitions', () => {
    expect([...significantWords('LEITE UN DE 1L 500G X2 LEITE')]).toEqual(['LEITE'])
  })
})

test.describe('similarProducts', () => {
  test('orders by shared words, then name, and keeps at most 3', () => {
    const candidates = [
      existing('Leite'), existing('Leite integral'), existing('Leite integral uht'), existing('Arroz'),
      existing('Achocolatado leite'),
    ]
    expect(similarProducts('LEITE INTEGRAL UHT 1L', candidates).map((candidate) => candidate.name))
      .toEqual(['Leite integral uht', 'Leite integral', 'Achocolatado leite'])
  })

  test('leaves out candidates without shared words, including digit-only matches', () => {
    expect(similarProducts('ARROZ TIPO 1 5KG', [existing('Feijao 5KG'), existing('Agua 1')])).toEqual([])
  })

  test('includes new products of the draft after existing ones with the same score and name', () => {
    const draft = created('Leite integral')
    const family = existing('Leite integral')
    expect(similarProducts('LEITE INTEGRAL', [draft, family])).toEqual([family, draft])
  })
})

test.describe('suggestCategory', () => {
  test('prefers the first existing similar product whose category is not other', () => {
    const similar = [created('Leite moca', 'snacks_sweets'), existing('Leite antigo', 'other'), existing('Leite', 'dairy_eggs_deli')]
    expect(suggestCategory('DETERGENTE LEITE', similar)).toBe('dairy_eggs_deli')
  })

  test('falls back to the dictionary', () => {
    expect(suggestCategory('LEITE UHT INTEGRAL 1L', [])).toBe('dairy_eggs_deli')
    expect(suggestCategory('ARROZ TIPO 1 5KG', [created('Arroz', 'produce')])).toBe('pantry_staples')
    expect(suggestCategory('Feijão carioca', [])).toBe('pantry_staples')
  })

  test('matches entries with * by prefix and the others only as whole words', () => {
    expect(suggestCategory('DETERG LIQ 500ML', [])).toBe('cleaning')
    expect(suggestCategory('REFRIGERANTE COLA 2L', [])).toBe('beverages')
    expect(suggestCategory('MACARRAO ESPAGUETE', [])).toBe('pantry_staples')
    expect(suggestCategory('MACAXEIRA', [])).toBeNull()
  })

  test('uses the category with most matched words and suggests nothing on a tie', () => {
    expect(suggestCategory('AGUA SANITARIA 1L', [])).toBeNull()
    expect(suggestCategory('QUEIJO MUSSARELA FATIADO PAO', [])).toBe('dairy_eggs_deli')
  })

  test('returns null without any match', () => {
    expect(suggestCategory('PRODUTO DIVERSO', [])).toBeNull()
  })
})

test.describe('nameKey', () => {
  test('ignores accents, case and repeated spaces like the backend NameKey', () => {
    expect(nameKey('  Café   TORRADO ')).toBe('cafe torrado')
    expect(nameKey('Feijão')).toBe(nameKey('feijao'))
    expect(nameKey('A\u00a0\tB')).toBe('a b')
    expect(nameKey('Arroz')).not.toBe(nameKey('Arroz integral'))
    expect(nameKey('Leite')).not.toBe(nameKey('Leites'))
  })
})
