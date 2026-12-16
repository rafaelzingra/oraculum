import { createContext, useContext } from 'react'
import type { Language } from './currentLanguage'
import type { TranslationKey, TranslationParams } from './translate'

export type I18nValue = {
  language: Language
  t: (key: TranslationKey, params?: TranslationParams) => string
  /** Troca na hora; com sessão, grava na conta (PUT) e avisa se falhar. */
  chooseLanguage: (language: Language) => void
  /** Aplica o idioma da conta sem gravar de volta. */
  applyAccountLanguage: (language: Language) => void
  setSessionActive: (active: boolean) => void
  saveFailed: boolean
}

export const I18nContext = createContext<I18nValue | null>(null)

export function useI18n(): I18nValue {
  const value = useContext(I18nContext)
  if (!value) throw new Error('useI18n precisa de I18nProvider.')
  return value
}
