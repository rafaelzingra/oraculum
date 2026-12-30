import { applyLanguage } from '../src/i18n/currentLanguage'
import { expect, test } from '@playwright/test'
import { requestReceiptDraft } from '../src/services/receipt'

// Feature 044: estes testes rodam fora do navegador; o padrão ali é pt, e os textos esperados estão em inglês.
applyLanguage('en')

// Feature 037: leitura do rascunho com `aiSuggestion` e `matchSource = 'ai'`. Sem `page`: não abre navegador.

const accessKey = '35261212345678000195650010000001231123456784'
const product = { id: '00000000-0000-4000-8000-000000000011', name: 'Rice', category: 'pantry_staples', unit: 'unidade' }

function item(extra: Record<string, unknown>) {
  return { description: 'BANANA PRATA KG', quantity: '1', unit: 'KG', unitPrice: '5.99', suggestedProduct: null,
    gtin: null, matchSource: null, ...extra }
}

async function read(items: unknown[]) {
  const original = globalThis.fetch
  globalThis.fetch = (async () => new Response(JSON.stringify({
    accessKey, issueDate: '2026-12-12', issuerName: 'MERCADO', alreadyImported: false, items,
  }), { status: 200, headers: { 'Content-Type': 'application/json' } })) as typeof fetch
  try {
    return await requestReceiptDraft('qr')
  } finally {
    globalThis.fetch = original
  }
}

test.describe('draft reading with AI fields', () => {
  test('accepts a suggestion, a link by AI and a draft without the field', async () => {
    const result = await read([
      item({ aiSuggestion: { name: 'Banana', category: 'produce' } }),
      item({ aiSuggestion: { name: 'Café', category: null } }),
      item({ suggestedProduct: product, matchSource: 'ai', aiSuggestion: null }),
      item({}),
    ])
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.draft.items[0].aiSuggestion).toEqual({ name: 'Banana', category: 'produce' })
    expect(result.draft.items[1].aiSuggestion).toEqual({ name: 'Café', category: null })
    expect(result.draft.items[2].matchSource).toBe('ai')
    expect(result.draft.items[3].aiSuggestion).toBeNull()
  })

  test('rejects values outside the contract', async () => {
    const invalid = [
      { aiSuggestion: { name: 'A', category: null } },
      { aiSuggestion: { name: 'x'.repeat(51), category: null } },
      { aiSuggestion: { name: ' Banana', category: null } },
      { aiSuggestion: { name: 'Banana', category: 'other' } },
      { aiSuggestion: { name: 'Banana', category: 'Hortifruti' } },
      { aiSuggestion: { name: 'Banana' } },
      { aiSuggestion: 'Banana' },
      { suggestedProduct: product, matchSource: 'ai', aiSuggestion: { name: 'Banana', category: null } },
      { matchSource: 'ai', aiSuggestion: null },
      { matchSource: 'other' },
    ]
    for (const extra of invalid) {
      const result = await read([item(extra)])
      expect(result.ok, JSON.stringify(extra)).toBe(false)
    }
  })

  // Feature 087: nome e categoria da regra local; ausentes valem nulo.
  test('reads the generic name and category, absent ones as null', async () => {
    const result = await read([
      item({ genericName: 'Frango', genericCategory: 'meat_seafood' }),
      item({ genericName: 'Refrigerante', genericCategory: null }),
      item({}),
    ])
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.draft.items[0].genericName).toBe('Frango')
    expect(result.draft.items[0].genericCategory).toBe('meat_seafood')
    expect(result.draft.items[1].genericCategory).toBeNull()
    expect(result.draft.items[2].genericName).toBeNull()
    expect(result.draft.items[2].genericCategory).toBeNull()
  })

  test('rejects an invalid generic name or category', async () => {
    const invalid = [
      { genericName: 'A' },
      { genericName: 'x'.repeat(51) },
      { genericName: 7 },
      { genericCategory: 'produce' },
      { genericCategory: 1 },
    ]
    for (const extra of invalid) {
      const result = await read([item(extra)])
      expect(result.ok, JSON.stringify(extra)).toBe(false)
    }
  })
})
