import { catalogPt } from './pt/catalog'
import { familyPt } from './pt/family'
import { invitationPt } from './pt/invitation'
import { purchasePt } from './pt/purchase'
import { receiptPt } from './pt/receipt'
import { shellPt } from './pt/shell'
import { shoppingPt } from './pt/shopping'

export const pt = {
  ...catalogPt,
  ...familyPt,
  ...invitationPt,
  ...purchasePt,
  ...receiptPt,
  ...shellPt,
  ...shoppingPt,
} as const
