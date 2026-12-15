import { isProductUnit } from '../types/product'
import type { PantryAction, PantryItem } from '../types/pantry'
import { sessionStatus } from './auth'

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const statuses = ['in_stock', 'running_low', 'out_of_stock']
const record = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null

function isItem(value: unknown): value is PantryItem {
  return record(value) && typeof value.productId === 'string' && uuid.test(value.productId)
    && typeof value.name === 'string' && typeof value.category === 'string'
    && typeof value.unit === 'string' && isProductUnit(value.unit)
    && typeof value.status === 'string' && statuses.includes(value.status)
    && typeof value.adjusted === 'boolean'
    && typeof value.lastPurchaseDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value.lastPurchaseDate)
}

export type PantryListResult = { ok: true; items: PantryItem[] } | { ok: false; message: string; authExpired?: boolean }

export async function listPantry(): Promise<PantryListResult> {
  try {
    const response = await fetch('/families/me/pantry')
    if (response.status === 401) return { ok: false, message: 'Please sign in again.', authExpired: true }
    if (response.status === 403) {
      const session = await sessionStatus()
      if (session === 'expired') return { ok: false, message: 'Please sign in again.', authExpired: true }
      return { ok: false, message: session === 'authenticated'
        ? 'Could not load pantry. Access unavailable.' : 'Could not load pantry. Could not verify your session.' }
    }
    if (response.status === 409) return { ok: false, message: 'Family not found.' }
    if (!response.ok) return { ok: false, message: 'Could not load pantry.' }
    const value: unknown = await response.json()
    if (Array.isArray(value) && value.every(isItem)) return { ok: true, items: value }
    return { ok: false, message: 'Invalid pantry response.' }
  } catch {
    return { ok: false, message: 'Could not load pantry.' }
  }
}

export type AdjustResult = { ok: true; item: PantryItem } | { ok: false; message: string }

/** Ajuste manual; em qualquer falha o estado da tela não muda. */
export async function adjustPantry(productId: string, action: PantryAction): Promise<AdjustResult> {
  const failure = { ok: false, message: 'Could not save the adjustment. Try again.' } as const
  try {
    const response = await fetch(`/families/me/pantry/products/${productId}/adjustment`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action }),
    })
    if (response.status === 401 || response.status === 403) {
      return { ok: false, message: 'Could not save the adjustment. Please sign in again.' }
    }
    if (response.status === 404) return { ok: false, message: 'This product is no longer in the pantry.' }
    if (!response.ok) return failure
    const value: unknown = await response.json()
    if (isItem(value) && value.productId === productId) return { ok: true, item: value }
  } catch {
    // Sem resposta confiável: o estado mostrado continua o anterior.
  }
  return failure
}

export type RemovalResult = { ok: true } | { ok: false; message: string }

async function changeRemoval(productId: string, method: 'PUT' | 'DELETE', failureText: string): Promise<RemovalResult> {
  const failure = { ok: false, message: failureText } as const
  try {
    const response = await fetch(`/families/me/pantry/products/${productId}/removal`, { method })
    if (response.status === 204) return { ok: true }
    if (response.status === 401 || response.status === 403) {
      return { ok: false, message: `${failureText.replace(/ Try again\.$/, '')} Please sign in again.` }
    }
    if (response.status === 404) return { ok: false, message: 'This product is no longer in the pantry.' }
  } catch {
    // Sem resposta confiável: o estado mostrado continua o anterior.
  }
  return failure
}

/** Esconde o produto da despensa; em qualquer falha o estado da tela não muda. */
export function removeFromPantry(productId: string): Promise<RemovalResult> {
  return changeRemoval(productId, 'PUT', 'Could not remove the product. Try again.')
}

/** Desfaz a remoção; em qualquer falha o estado da tela não muda. */
export function undoPantryRemoval(productId: string): Promise<RemovalResult> {
  return changeRemoval(productId, 'DELETE', 'Could not undo the removal. Try again.')
}
