import type { Store } from '../types/store'
import { sessionStatus } from './auth'
import { catalogMutation } from './catalog'
import { mutate, type MutationResult } from './mutation'
import { translate } from '../i18n/translate'

// eslint-disable-next-line no-control-regex -- The specified whitespace set includes control characters.
const outerSpaces = /^[\u0009-\u000d\u0020\u0085\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff]+|[\u0009-\u000d\u0020\u0085\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff]+$/g

export function normalizeStoreName(name: string): string {
  return name.replace(outerSpaces, '')
}

export function validStoreName(name: string): boolean {
  const length = [...normalizeStoreName(name)].length
  return length >= 2 && length <= 50
}

function isStore(value: unknown): value is Store {
  return typeof value === 'object' && value !== null
    && 'id' in value && typeof value.id === 'string'
    && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value.id)
    && 'name' in value && typeof value.name === 'string'
    && validStoreName(value.name) && normalizeStoreName(value.name) === value.name
}

export async function listStores(): Promise<
  { ok: true; stores: Store[] } | { ok: false; message: string; authExpired?: boolean }
> {
  try {
    const response = await fetch('/families/me/stores')
    if (response.status === 401) {
      return { ok: false, message: translate('family.please_sign_in'), authExpired: true }
    }
    if (response.status === 403) {
      const session = await sessionStatus()
      if (session === 'expired') return { ok: false, message: translate('family.please_sign_in'), authExpired: true }
      return { ok: false, message: session === 'authenticated'
        ? translate('store.load_access')
        : translate('store.load_session') }
    }
    if (response.status === 409) return { ok: false, message: translate('catalog.family_missing') }
    if (!response.ok) return { ok: false, message: translate('store.load_failed') }
    const stores: unknown = await response.json()
    if (Array.isArray(stores) && stores.every(isStore)) return { ok: true, stores }
    return { ok: false, message: translate('store.invalid_response') }
  } catch {
    return { ok: false, message: translate('store.load_failed') }
  }
}

export async function createStore(name: string): Promise<MutationResult<Store>> {
  const result = await mutate('/families/me/stores', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name }),
  }, (value): value is Store => isStore(value) && value.name === name, translate('store.created'), 201)
  if (result.outcome === 'unknown' && result.authExpired) {
    const session = await sessionStatus()
    if (session !== 'expired') {
      return { outcome: 'unknown', authExpired: false, message: session === 'authenticated'
        ? translate('store.unknown_access')
        : translate('purchase.unknown_session') }
    }
  }
  return result
}

export function updateStore(id: string, name: string) {
  return catalogMutation(`/families/me/stores/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name }),
  }, (value): value is Store => isStore(value) && value.id === id)
}

export function deleteStore(id: string) {
  return catalogMutation(`/families/me/stores/${id}`, { method: 'DELETE' },
    (value): value is undefined => value === undefined)
}
