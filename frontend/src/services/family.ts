import type { Family, FamilyResult } from '../types/family'
import { mutate } from './mutation'
import { translate } from '../i18n/translate'

function isFamily(value: unknown): value is Family {
  return typeof value === 'object' && value !== null && 'id' in value && typeof value.id === 'string'
    && 'name' in value && typeof value.name === 'string'
}

export async function getCurrentFamily(timeoutMs?: number): Promise<FamilyResult> {
  try {
    const response = await fetch('/families/me', timeoutMs === undefined ? undefined : { signal: AbortSignal.timeout(timeoutMs) })
    if (response.status === 401 || response.status === 403) {
      return { ok: false, message: translate('family.please_sign_in'), authExpired: true }
    }
    if (response.status === 404) {
      try {
        const body: unknown = await response.json()
        if (typeof body === 'object' && body !== null && 'code' in body && body.code === 'FAMILY_NOT_FOUND') {
          return { ok: true, message: translate('family.none_created') }
        }
      } catch {
        return { ok: false, message: translate('family.request_failed') }
      }
      return { ok: false, message: translate('family.request_failed') }
    }
    if (!response.ok) return { ok: false, message: translate('family.request_failed') }

    const family: unknown = await response.json()
    if (isFamily(family)) return { ok: true, message: translate('family.found'), family }
    return { ok: false, message: translate('family.invalid_response') }
  } catch {
    return { ok: false, message: translate('common.api_unreachable'), unreachable: true }
  }
}

export async function createFamily(name: string) {
  return mutate('/families', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    }, isFamily, translate('family.created'))
}

export async function updateFamilyName(name: string) {
  return mutate('/families/me', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name }),
  }, isFamily, translate('family.updated'))
}
