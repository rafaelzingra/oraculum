import { memberGenders, type MemberGender } from '../types/member'
import { useI18n } from '../i18n/I18nContext'

const labelKeys = {
  UNSPECIFIED: 'family.gender_unspecified',
  MALE: 'family.gender_male',
  FEMALE: 'family.gender_female',
} as const

/** Gênero do membro (Feature 055): só escolhe o bonequinho. */
export function GenderSelect({ label, value, onChange, disabled }: {
  label: string
  value: MemberGender
  onChange: (gender: MemberGender) => void
  disabled?: boolean
}) {
  const { t } = useI18n()
  return (
    <label className="field">
      <span>{label}</span>
      <select value={value} disabled={disabled} onChange={(event) => onChange(event.target.value as MemberGender)}>
        {memberGenders.map((gender) => <option key={gender} value={gender}>{t(labelKeys[gender])}</option>)}
      </select>
    </label>
  )
}
