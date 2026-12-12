import { isProductUnit, type Product, type ProductUnit } from '../types/product'
import { sessionStatus } from './auth'
import { catalogMutation } from './catalog'
import { mutate } from './mutation'

function isProduct(value: unknown): value is Product {
  return typeof value === 'object' && value !== null
    && 'id' in value && typeof value.id === 'string'
    && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value.id)
    && 'name' in value && typeof value.name === 'string'
    && 'category' in value && typeof value.category === 'string'
    && 'unit' in value && typeof value.unit === 'string' && isProductUnit(value.unit)
}

export async function listProducts(): Promise<
  { ok: true; products: Product[] } | { ok: false; message: string; authExpired?: boolean }
> {
  try {
    const response = await fetch('/families/me/products')
    if (response.status === 401) {
      return { ok: false, message: 'Please sign in again.', authExpired: true }
    }
    if (response.status === 403) {
      const session = await sessionStatus()
      if (session === 'expired') return { ok: false, message: 'Please sign in again.', authExpired: true }
      return { ok: false, message: session === 'authenticated'
        ? 'Could not load products. Access unavailable.' : 'Could not load products. Could not verify your session.' }
    }
    if (response.status === 409) return { ok: false, message: 'Family not found.' }
    if (!response.ok) return { ok: false, message: 'Could not load products.' }
    const products: unknown = await response.json()
    if (Array.isArray(products) && products.every(isProduct)) return { ok: true, products }
    return { ok: false, message: 'Invalid product response.' }
  } catch {
    return { ok: false, message: 'Could not load products.' }
  }
}

export function createProduct(name: string, category: string, unit: ProductUnit) {
  return mutate('/families/me/products', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, category, unit }),
  }, (value): value is Product => isProduct(value)
    && value.name === name && value.category === category && value.unit === unit, 'Product created.', 201)
}

export function updateProduct(id: string, name: string, category: string, unit: ProductUnit) {
  return catalogMutation(`/families/me/products/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, category, unit }),
  }, (value): value is Product => isProduct(value) && value.id === id)
}

export function deleteProduct(id: string) {
  return catalogMutation(`/families/me/products/${id}`, { method: 'DELETE' },
    (value): value is undefined => value === undefined)
}
