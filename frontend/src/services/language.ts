import type { Language } from '../i18n/currentLanguage'

/** Grava o idioma na conta (Feature 044). Falha de rede ou status diferente de 204 devolve false. */
export async function saveAccountLanguage(language: Language): Promise<boolean> {
  try {
    const response = await fetch('/auth/me/language', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ language }),
    })
    return response.status === 204
  } catch {
    return false
  }
}
