import { useI18n } from '../i18n/I18nContext'
import { useTheme } from '../theme/ThemeContext'

/** Botão do tema no cabeçalho (Feature 046): lua no claro, sol no escuro. */
export function ThemeToggle() {
  const { t } = useI18n()
  const { theme, toggleTheme } = useTheme()
  const dark = theme === 'dark'
  return (
    <button
      type="button"
      className="theme-toggle"
      aria-pressed={dark}
      aria-label={t(dark ? 'theme.use_light' : 'theme.use_dark')}
      onClick={toggleTheme}
    >
      <span className="topbar-emoji" aria-hidden="true">{dark ? '☀️' : '🌙'}</span>
    </button>
  )
}
