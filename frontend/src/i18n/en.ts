import type { pt } from './pt'
import { familyEn } from './en/family'
import { invitationEn } from './en/invitation'
import { shellEn } from './en/shell'

export const en: Record<keyof typeof pt, string> = {
  ...familyEn,
  ...invitationEn,
  ...shellEn,
}
