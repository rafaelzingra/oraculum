import type { pt } from './pt'
import { catalogEn } from './en/catalog'
import { familyEn } from './en/family'
import { invitationEn } from './en/invitation'
import { purchaseEn } from './en/purchase'
import { receiptEn } from './en/receipt'
import { shellEn } from './en/shell'
import { shoppingEn } from './en/shopping'

export const en: Record<keyof typeof pt, string> = {
  ...catalogEn,
  ...familyEn,
  ...invitationEn,
  ...purchaseEn,
  ...receiptEn,
  ...shellEn,
  ...shoppingEn,
}
