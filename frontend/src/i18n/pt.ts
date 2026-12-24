import { adminPt } from './pt/admin'
import { calendarPt } from './pt/calendar'
import { catalogPt } from './pt/catalog'
import { familyPt } from './pt/family'
import { insightsPt } from './pt/insights'
import { invitationPt } from './pt/invitation'
import { pantryPt } from './pt/pantry'
import { productSearchPt } from './pt/productSearch'
import { purchasePt } from './pt/purchase'
import { receiptPt } from './pt/receipt'
import { recipesPt } from './pt/recipes'
import { shellPt } from './pt/shell'
import { shoppingPt } from './pt/shopping'

export const pt = {
  ...adminPt,
  ...calendarPt,
  ...catalogPt,
  ...familyPt,
  ...insightsPt,
  ...invitationPt,
  ...pantryPt,
  ...productSearchPt,
  ...purchasePt,
  ...receiptPt,
  ...recipesPt,
  ...shellPt,
  ...shoppingPt,
} as const
