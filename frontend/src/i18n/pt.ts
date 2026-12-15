import { familyPt } from './pt/family'
import { invitationPt } from './pt/invitation'
import { shellPt } from './pt/shell'

export const pt = {
  ...familyPt,
  ...invitationPt,
  ...shellPt,
} as const
