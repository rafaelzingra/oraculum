import { isProductUnit, type Product } from '../types/product'
import type { CreatedPantryEntry, PantryEntryInput, PantryProduct } from '../types/pantry'
import { sessionStatus } from './auth'
import { mutate, type MutationResult } from './mutation'

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const record = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null

export function normalizePantryQuantity(value: string): string | null {
  const cleaned = value.replace(/^ +| +$/g, '')
  if (!/^[0-9]+(?:[,.][0-9]{1,3})?$/.test(cleaned)) return null
  const [whole, fraction = ''] = cleaned.replace(',', '.').split('.')
  const canonical = whole.replace(/^0+(?=\d)/, '')
  if (canonical.length > 6 || (canonical === '0' && /^0*$/.test(fraction))) return null
  return cleaned.replace(',', '.')
}

function isProduct(value: unknown): value is Product {
  return record(value) && typeof value.id === 'string' && uuid.test(value.id)
    && typeof value.name === 'string' && typeof value.category === 'string'
    && typeof value.unit === 'string' && isProductUnit(value.unit)
}

function validDateTime(value: unknown): value is string {
  return typeof value === 'string' && Number.isFinite(Date.parse(value))
}

function decimalKey(value: string): string {
  const [whole, fraction = ''] = value.replace(',', '.').split('.')
  return `${whole.replace(/^0+(?=\d)/, '')}.${fraction.replace(/0+$/, '')}`
}

function validEntry(value: unknown): boolean {
  return record(value) && typeof value.id === 'string' && uuid.test(value.id)
    && typeof value.quantity === 'string'
    && normalizePantryQuantity(value.quantity.replace('.', ',')) !== null
    && validDateTime(value.recordedAt)
}

function isPantryProduct(value: unknown): value is PantryProduct {
  return isProduct(value) && 'registeredTotal' in value && 'entries' in value
    && typeof value.registeredTotal === 'string'
    && /^[0-9]+\.[0-9]{3}$/.test(value.registeredTotal)
    && Array.isArray(value.entries) && value.entries.length > 0 && value.entries.every(validEntry)
}

function isCreatedEntry(value: unknown): value is CreatedPantryEntry {
  return record(value) && typeof value.id === 'string' && uuid.test(value.id)
    && isProduct(value.product) && typeof value.quantity === 'string'
    && normalizePantryQuantity(value.quantity.replace('.', ',')) !== null
    && validDateTime(value.recordedAt)
}

export async function listPantry(): Promise<
  { ok: true; pantry: PantryProduct[] } | { ok: false; message: string; authExpired?: boolean }
> {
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
    if (Array.isArray(value) && value.every(isPantryProduct)) return { ok: true, pantry: value }
    return { ok: false, message: 'Invalid pantry response.' }
  } catch {
    return { ok: false, message: 'Could not load pantry.' }
  }
}

export async function createPantryEntry(input: PantryEntryInput, products: Product[]): Promise<MutationResult<CreatedPantryEntry>> {
  const expectedQuantity = normalizePantryQuantity(input.quantity)
  const result = await mutate('/families/me/pantry/entries', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  }, (value): value is CreatedPantryEntry => isCreatedEntry(value)
    && value.product.id === input.productId
    && products.some((product) => product.id === value.product.id && product.name === value.product.name
      && product.category === value.product.category && product.unit === value.product.unit)
    && expectedQuantity !== null && decimalKey(value.quantity) === decimalKey(expectedQuantity),
  'Entry registered.', 201)
  if (result.outcome === 'unknown' && result.authExpired) {
    const session = await sessionStatus()
    if (session !== 'expired') return { outcome: 'unknown', authExpired: false, message: session === 'authenticated'
      ? 'Outcome unknown. Access to pantry is unavailable.' : 'Outcome unknown. Could not verify your session.' }
  }
  return result
}
