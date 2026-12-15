import { getLanguage } from './currentLanguage'
import { en } from './en'
import { pt } from './pt'

export type TranslationKey = keyof typeof pt
export type TranslationParams = Record<string, string | number>

const dictionaries: Record<'pt' | 'en', Record<TranslationKey, string>> = { pt, en }

/** Texto da chave no idioma atual, com `{param}` substituído. Usado também fora do React (serviços). */
export function translate(key: TranslationKey, params?: TranslationParams): string {
  const text = dictionaries[getLanguage()][key] ?? pt[key] ?? key
  if (!params) return text
  return text.replace(/\{(\w+)\}/g, (match, name: string) => (name in params ? String(params[name]) : match))
}
