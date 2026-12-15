import { applyLanguage } from '../src/i18n/currentLanguage'
import { expect, test } from '@playwright/test'
import { normalizeStoreName, validStoreName } from '../src/services/store'

// Feature 044: estes testes rodam fora do navegador; o padrão ali é pt, e os textos esperados estão em inglês.
applyLanguage('en')

test('normalizes the exact Unicode whitespace set and counts code points', () => {
  const spaces = '\u0009\u000a\u000b\u000c\u000d\u0020\u0085\u00a0\u1680'
    + '\u2000\u2001\u2002\u2003\u2004\u2005\u2006\u2007\u2008\u2009\u200a'
    + '\u2028\u2029\u202f\u205f\u3000\ufeff'
  expect(normalizeStoreName(`${spaces}Green  Tea${spaces}`)).toBe('Green  Tea')
  expect(normalizeStoreName('\u200bName\u200b')).toBe('\u200bName\u200b')
  for (const name of ['', '\u0085\ufeff', '😀', '😀'.repeat(51)]) expect(validStoreName(name)).toBe(false)
  for (const name of ['😀😀', '😀'.repeat(50)]) expect(validStoreName(name)).toBe(true)
})
