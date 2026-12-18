import { useI18n } from '../i18n/I18nContext'

/** Botão único de idioma: mostra o idioma atual e, ao toque, troca para o outro (Feature 048). */
export function LanguageSwitch() {
  const { language, chooseLanguage, saveFailed, t } = useI18n()
  const target = language === 'pt' ? 'en' : 'pt'
  return (
    <div className="language-switch">
      <button
        type="button"
        className="language-switch__button"
        aria-label={t('language.switch_to', { current: language.toUpperCase(), target: target.toUpperCase() })}
        onClick={() => chooseLanguage(target)}
      >{language.toUpperCase()}</button>
      {saveFailed && <span className="language-switch__warning" role="status">{t('language.save_failed')}</span>}
    </div>
  )
}
