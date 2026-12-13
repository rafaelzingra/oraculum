import type { RecipeSuggestion } from '../types/recipes'
import { sessionStatus } from './auth'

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
}

export type RecipesResult = { ok: true; recipes: RecipeSuggestion[] } | { ok: false; message: string; authExpired?: boolean }

export async function listRecipeSuggestions(): Promise<RecipesResult> {
  try {
    const response = await fetch('/families/me/recipes/suggestions')
    if (response.status === 401) return { ok: false, message: 'Please sign in again.', authExpired: true }
    if (response.status === 403) {
      const session = await sessionStatus()
      if (session === 'expired') return { ok: false, message: 'Please sign in again.', authExpired: true }
      return { ok: false, message: session === 'authenticated'
        ? 'Could not load recipes. Access unavailable.' : 'Could not load recipes. Could not verify your session.' }
    }
    if (response.status === 409) return { ok: false, message: 'Family not found.' }
    if (!response.ok) return { ok: false, message: 'Could not load recipes.' }
    const value: unknown = await response.json()
    if (Array.isArray(value) && value.every(isSuggestion)) return { ok: true, recipes: value }
    return { ok: false, message: 'Invalid recipes response.' }
  } catch {
    return { ok: false, message: 'Could not load recipes.' }
  }
}
