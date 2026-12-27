import { productCategories } from '../types/product'
import { useI18n } from '../i18n/I18nContext'

type Props = {
  label: string
  value: string
  onChange: (value: string) => void
  disabled?: boolean
  invalid?: boolean
  /** Nome acessível quando o rótulo visível é curto (Feature 080); deve conter o texto visível. */
  ariaLabel?: string
}

/** Categoria só da lista padronizada (Feature 019, FR-003). */
export function CategorySelect({ label, value, onChange, disabled, invalid, ariaLabel }: Props) {
  const { t } = useI18n()
  return (
    <label className="field">
      <span>{label}</span>
      <select value={value} disabled={disabled} aria-invalid={invalid || undefined} aria-label={ariaLabel} onChange={(event) => onChange(event.target.value)}>
        <option value="">{t('category.select')}</option>
        {productCategories.map((category) => <option key={category.code} value={category.code}>{t(category.labelKey)}</option>)}
      </select>
    </label>
  )
}
