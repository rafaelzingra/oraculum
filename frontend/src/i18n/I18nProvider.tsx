import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react'
import { applyLanguage, getLanguage, type Language } from './currentLanguage'
import { I18nContext, type I18nValue } from './I18nContext'
import { translate } from './translate'
import { saveAccountLanguage } from '../services/language'

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>(() => getLanguage())
  const [saveFailed, setSaveFailed] = useState(false)
  const sessionActive = useRef(false)

  const applyAccountLanguage = useCallback((next: Language) => {
    if (next === getLanguage()) return
    applyLanguage(next)
    setLanguage(next)
  }, [])

  const chooseLanguage = useCallback((next: Language) => {
    applyLanguage(next)
    setLanguage(next)
    setSaveFailed(false)
    if (!sessionActive.current) return
    void saveAccountLanguage(next).then((ok) => {
      if (getLanguage() === next) setSaveFailed(!ok)
    })
  }, [])

  const setSessionActive = useCallback((active: boolean) => {
    sessionActive.current = active
  }, [])

  const value = useMemo<I18nValue>(() => ({
    language,
    // `language` entra nas dependências: o `t` novo faz os componentes re-renderizarem na troca.
    t: (key, params) => translate(key, params),
    chooseLanguage,
    applyAccountLanguage,
    setSessionActive,
    saveFailed,
  }), [language, chooseLanguage, applyAccountLanguage, setSessionActive, saveFailed])

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}
