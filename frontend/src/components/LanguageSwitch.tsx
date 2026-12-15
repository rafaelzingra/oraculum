import { useI18n } from '../i18n/I18nContext'
import type { Language } from '../i18n/currentLanguage'

const options: Language[] = ['pt', 'en']

/** "PT | EN": dois botões com aria-pressed (Feature 044). */
export function LanguageSwitch() {
  const { language, chooseLanguage, saveFailed, t } = useI18n()
  return (
    <div className="language-switch" role="group" aria-label={t('language.label')}>
      {options.map((option) => (
        <button
          key={option}
          type="button"
          className="language-switch__button"
          aria-pressed={language === option}
          onClick={() => chooseLanguage(option)}
        >{option.toUpperCase()}</button>
      ))}
      {saveFailed && <span className="language-switch__warning" role="status">{t('language.save_failed')}</span>}
    </div>
  )
}
