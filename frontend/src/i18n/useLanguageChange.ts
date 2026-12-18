import { useEffect, useRef } from 'react'
import { useI18n } from './I18nContext'

/** Roda `callback` quando o idioma muda (não na montagem). Avisos em estado ficam no idioma antigo: quem usa limpa e relê o que falhou. */
export function useLanguageChange(callback: () => void) {
  const { language } = useI18n()
  const last = useRef(language)
  const latest = useRef(callback)
  latest.current = callback
  useEffect(() => {
    if (last.current === language) return
    last.current = language
    latest.current()
  }, [language])
}
