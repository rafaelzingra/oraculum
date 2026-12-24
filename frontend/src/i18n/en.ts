import type { pt } from './pt'
import { adminEn } from './en/admin'
import { calendarEn } from './en/calendar'
import { catalogEn } from './en/catalog'
import { familyEn } from './en/family'
import { insightsEn } from './en/insights'
import { invitationEn } from './en/invitation'
import { pantryEn } from './en/pantry'
import { productSearchEn } from './en/productSearch'
import { purchaseEn } from './en/purchase'
import { receiptEn } from './en/receipt'
import { recipesEn } from './en/recipes'
import { shellEn } from './en/shell'
import { shoppingEn } from './en/shopping'

export const en: Record<keyof typeof pt, string> = {
  ...adminEn,
  ...calendarEn,
  ...catalogEn,
  ...familyEn,
  ...insightsEn,
  ...invitationEn,
  ...pantryEn,
  ...productSearchEn,
  ...purchaseEn,
  ...receiptEn,
  ...recipesEn,
  ...shellEn,
  ...shoppingEn,
}
