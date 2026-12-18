/** Idioma atual fora do React (serviços, formatação). Feature 044. */
export type Language = 'pt' | 'en'

export const LANGUAGE_STORAGE_KEY = 'oraculum.language'

export function isLanguage(value: unknown): value is Language {
  return value === 'pt' || value === 'en'
}

function readStored(): Language {
  if (typeof window === 'undefined') return 'pt'
  try {
    const stored = window.localStorage.getItem(LANGUAGE_STORAGE_KEY)
    if (isLanguage(stored)) return stored
  } catch {
    // localStorage indisponível: segue com o padrão.
  }
  return 'pt'
}

let current: Language = readStored()

export function getLanguage(): Language {
  return current
}

/** Muda o idioma atual, guarda no localStorage e acompanha `<html lang>` (Q9). */
export function applyLanguage(language: Language) {
  current = language
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language)
  } catch {
    // Sem localStorage a troca vale só até recarregar.
  }
  document.documentElement.lang = language
}

if (typeof document !== 'undefined') document.documentElement.lang = current
