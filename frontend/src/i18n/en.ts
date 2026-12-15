import type { pt } from './pt'
import { shellEn } from './en/shell'

export const en: Record<keyof typeof pt, string> = {
  ...shellEn,
}
