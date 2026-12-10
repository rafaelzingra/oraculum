import type { Family, FamilyResult } from '../types/family'
import { mutate } from './mutation'

function isFamily(value: unknown): value is Family {
  return typeof value === 'object' && value !== null && 'id' in value && typeof value.id === 'string'
    && 'name' in value && typeof value.name === 'string'
}

export async function getCurrentFamily(): Promise<FamilyResult> {
  try {
    const response = await fetch('/families/me')
    if (response.status === 401 || response.status === 403) {
      return { ok: false, message: 'Please sign in again.', authExpired: true }
    }
    if (response.status === 404) {
      try {
        const body: unknown = await response.json()
        if (typeof body === 'object' && body !== null && 'code' in body && body.code === 'FAMILY_NOT_FOUND') {
          return { ok: true, message: 'No family created yet.' }
        }
      } catch {
        return { ok: false, message: 'The family request failed.' }
      }
      return { ok: false, message: 'The family request failed.' }
    }
    if (!response.ok) return { ok: false, message: 'The family request failed.' }

    const family: unknown = await response.json()
    if (isFamily(family)) return { ok: true, message: 'Family found.', family }
    return { ok: false, message: 'Invalid family response.' }
  } catch {
    return { ok: false, message: 'API unreachable.' }
  }
}

export async function createFamily(name: string) {
  return mutate('/families', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    }, isFamily, 'Family created.')
}

export async function updateFamilyName(name: string) {
  return mutate('/families/me', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name }),
  }, isFamily, 'Family updated.')
}
