import type { RecipeSuggestion } from '../types/recipes'
import { sessionStatus } from './auth'
import { translate } from '../i18n/translate'

const record = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null
const count = (value: unknown) => typeof value === 'number' && Number.isInteger(value) && value >= 0

function isIngredient(value: unknown) {
  return record(value) && typeof value.name === 'string' && typeof value.quantity === 'string'
    && typeof value.basic === 'boolean' && typeof value.available === 'boolean'
}

function isSuggestion(value: unknown): value is RecipeSuggestion {
  return record(value) && typeof value.id === 'string' && typeof value.name === 'string'
    && count(value.prepMinutes) && ['easy', 'medium', 'hard'].includes(value.difficulty as string)
    && count(value.servings) && count(value.availableCount) && count(value.missingCount)
    && Array.isArray(value.ingredients) && value.ingredients.every(isIngredient)
    && Array.isArray(value.steps) && value.steps.every((step) => typeof step === 'string')
    && (value.matchedIngredient === undefined || value.matchedIngredient === null || typeof value.matchedIngredient === 'string')
}

export type RecipesResult = { ok: true; recipes: RecipeSuggestion[] } | { ok: false; message: string; authExpired?: boolean }

export async function listRecipeSuggestions(q?: string): Promise<RecipesResult> {
  try {
    const response = await fetch(q ? `/families/me/recipes/suggestions?q=${encodeURIComponent(q)}` : '/families/me/recipes/suggestions')
    if (response.status === 401) return { ok: false, message: translate('recipes.svc_signin'), authExpired: true }
    if (response.status === 403) {
      const session = await sessionStatus()
      if (session === 'expired') return { ok: false, message: translate('recipes.svc_signin'), authExpired: true }
      return { ok: false, message: session === 'authenticated'
        ? translate('recipes.svc_access') : translate('recipes.svc_session') }
    }
    if (response.status === 409) return { ok: false, message: translate('recipes.svc_family') }
    if (!response.ok) return { ok: false, message: translate('recipes.svc_load') }
    const value: unknown = await response.json()
    if (Array.isArray(value) && value.every(isSuggestion)) return { ok: true, recipes: value }
    return { ok: false, message: translate('recipes.svc_invalid') }
  } catch {
    return { ok: false, message: translate('recipes.svc_load') }
  }
}

const EMOJI_RULES: [string[], string][] = [
  [['frango'], '🍗'], [['carne'], '🥩'], [['macarrao'], '🍝'], [['arroz-doce'], '🍮'], [['bolo'], '🍰'],
  [['arroz', 'feijao', 'cuscuz'], '🍚'], [['ovo', 'omelete', 'panqueca'], '🍳'], [['sopa', 'creme', 'feijoada'], '🍲'],
  [['salada'], '🥗'], [['pizza'], '🍕'], [['pao', 'misto'], '🥪'], [['batata', 'pure'], '🥔'],
  [['vitamina'], '🥤'], [['quibe', 'torta'], '🥧'],
]

/** Emoji do cartão pelo id da receita: a primeira regra cujo trecho aparece no id; senão o prato genérico. */
export function RecipeEmoji(id: string): string {
  return EMOJI_RULES.find(([parts]) => parts.some((part) => id.includes(part)))?.[1] ?? '🍽️'
}
