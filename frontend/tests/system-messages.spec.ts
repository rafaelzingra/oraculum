import { expect, test } from '@playwright/test'
import { en } from '../src/i18n/en'
import { pt } from '../src/i18n/pt'

// Feature 078: mensagens de sistema sem jargão. Lista fechada (Solutions, Componentes, i18n).
const systemKeys = [
  'common.api_unreachable', 'auth.request_failed', 'family.request_failed', 'member.request_failed',
  'mutation.unknown', 'mutation.unknown_sign_in', 'app.state_unknown', 'app.state_unknown_sign_in',
  'purchase.unknown_access', 'purchase.unknown_session', 'store.unknown_access', 'catalog.invalid_response',
  'family.invalid_response', 'member.invalid_response', 'purchase.invalid_response', 'store.invalid_response',
  'purchase.uncertain', 'receipt.uncertain', 'store.uncertain', 'common.try_again',
] as const
const forbidden = /requisição|\bAPI\b|resultado desconhecido|request|outcome unknown/i

test('pt and en have the same keys', () => {
  expect(Object.keys(en).sort()).toEqual(Object.keys(pt).sort())
})

for (const key of systemKeys) {
  test(`system message ${key} has no forbidden terms`, () => {
    for (const dictionary of [pt, en] as Record<string, string>[]) {
      expect(dictionary[key]).toBeTruthy()
      expect(dictionary[key]).not.toMatch(forbidden)
    }
  })
}

// US4.2 e US4.3: resultado desconhecido e novo envio pedem para conferir antes de repetir.
const unknownKeys = ['mutation.unknown', 'mutation.unknown_sign_in', 'purchase.unknown_access', 'purchase.unknown_session', 'store.unknown_access'] as const
const uncertainKeys = ['purchase.uncertain', 'receipt.uncertain', 'store.uncertain'] as const

for (const key of [...unknownKeys, ...uncertainKeys]) {
  test(`${key} asks to check before repeating`, () => {
    expect((pt as Record<string, string>)[key]).toMatch(/confira/i)
    expect((en as Record<string, string>)[key]).toMatch(/check/i)
  })
}

for (const key of uncertainKeys) {
  test(`${key} warns that sending again may duplicate`, () => {
    expect((pt as Record<string, string>)[key]).toMatch(/repetid/i)
    expect((en as Record<string, string>)[key]).toMatch(/duplicate/i)
  })
}
