import type { TranslationKey } from '../i18n/translate'

/** Saudação pelo horário local do aparelho, sem nome (Feature 053, Q5): 5h-11h59, 12h-17h59 e o resto. */
export function greetingFor(now: Date = new Date()): { key: TranslationKey; emoji: string } {
  const hour = now.getHours()
  if (hour >= 5 && hour < 12) return { key: 'dashboard.greeting_morning', emoji: '☀️' }
  if (hour >= 12 && hour < 18) return { key: 'dashboard.greeting_afternoon', emoji: '🌤️' }
  return { key: 'dashboard.greeting_evening', emoji: '🌙' }
}
