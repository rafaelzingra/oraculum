import { productCategories } from '../types/product'

type Props = {
  label: string
  value: string
  onChange: (value: string) => void
  disabled?: boolean
  invalid?: boolean
}

/** Categoria só da lista padronizada (Feature 019, FR-003). */
export function CategorySelect({ label, value, onChange, disabled, invalid }: Props) {
  return (
    <label className="field">
      <span>{label}</span>
      <select value={value} disabled={disabled} aria-invalid={invalid || undefined} onChange={(event) => onChange(event.target.value)}>
        <option value="">Select a category</option>
        {productCategories.map((category) => <option key={category.code} value={category.code}>{category.label}</option>)}
      </select>
    </label>
  )
}
