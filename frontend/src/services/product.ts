import { isProductUnit, type Product, type ProductUnit } from '../types/product'
import { sessionStatus } from './auth'
import { catalogMutation } from './catalog'
import { mutate } from './mutation'
import { translate } from '../i18n/translate'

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
      return { ok: false, message: translate('family.please_sign_in'), authExpired: true }
    }
    if (response.status === 403) {
      const session = await sessionStatus()
      if (session === 'expired') return { ok: false, message: translate('family.please_sign_in'), authExpired: true }
      return { ok: false, message: session === 'authenticated'
        ? translate('catalog.load_access') : translate('catalog.load_session') }
    }
    if (response.status === 409) return { ok: false, message: translate('catalog.family_missing') }
    if (!response.ok) return { ok: false, message: translate('catalog.load_failed') }
    const products: unknown = await response.json()
    if (Array.isArray(products) && products.every(isProduct)) return { ok: true, products }
    return { ok: false, message: translate('catalog.invalid_response') }
  } catch {
    return { ok: false, message: translate('catalog.load_failed') }
  }
}

export function createProduct(name: string, category: string, unit: ProductUnit) {
  return mutate('/families/me/products', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, category, unit }),
  }, (value): value is Product => isProduct(value)
    && value.name === name && value.category === category && value.unit === unit, translate('product.created'), 201)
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
