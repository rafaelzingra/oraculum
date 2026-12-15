import type { FamilyMember } from '../types/member'
import { mutate } from './mutation'

function isMember(value: unknown): value is FamilyMember {
  return typeof value === 'object' && value !== null && 'id' in value && typeof value.id === 'string'
    && 'name' in value && typeof value.name === 'string'
    && 'responsible' in value && typeof value.responsible === 'boolean'
    && 'primary' in value && typeof value.primary === 'boolean'
    && (!('birthDate' in value) || value.birthDate === null || typeof value.birthDate === 'string')
}

async function readError(response: Response): Promise<string> {
  try {
    const body: unknown = await response.json()
    if (typeof body === 'object' && body !== null && 'error' in body && typeof body.error === 'string') {
      return body.error
    }
  } catch {
    return 'The member request failed.'
  }
  return 'The member request failed.'
}

export async function listFamilyMembers(): Promise<
  { ok: true; members: FamilyMember[] } | { ok: false; message: string; authExpired?: boolean }
> {
  try {
    const response = await fetch('/families/me/members')
    if (response.status === 401 || response.status === 403) {
      return { ok: false, message: 'Please sign in again.', authExpired: true }
    }
    if (!response.ok) return { ok: false, message: await readError(response) }
    const members: unknown = await response.json()
    if (Array.isArray(members) && members.every(isMember)) return { ok: true, members }
    return { ok: false, message: 'Invalid member response.' }
  } catch {
    return { ok: false, message: 'API unreachable.' }
  }
}

export async function createFamilyMember(name: string) {
  return mutate('/families/me/members', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    }, isMember, 'Member created.')
}

export async function updateMemberResponsible(id: string, responsible: boolean) {
  return mutate(`/families/me/members/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ responsible }),
    }, (value): value is FamilyMember => isMember(value) && value.id === id, 'Responsibility updated.')
}

export async function updateMemberName(id: string, name: string) {
  return mutate(`/families/me/members/${id}/name`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name }),
  }, (value): value is FamilyMember => isMember(value) && value.id === id, 'Member updated.')
}

/** birthDate em YYYY-MM-DD, ou null para limpar. */
export async function updateMemberBirthDate(id: string, birthDate: string | null) {
  return mutate(`/families/me/members/${id}/birth-date`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ birthDate }),
  }, (value): value is FamilyMember => isMember(value) && value.id === id, 'Member updated.')
}

export async function removeFamilyMember(id: string) {
  return mutate(`/families/me/members/${id}`, { method: 'DELETE' },
    (value): value is undefined => value === undefined, 'Member removed.')
}

function isMemberList(value: unknown): value is FamilyMember[] {
  return Array.isArray(value) && value.every(isMember)
}

export async function selectPrimary(id: string) {
  return mutate(`/families/me/members/${id}/primary`, { method: 'PUT' }, isMemberList, 'Primary updated.')
}

export async function clearPrimary() {
  return mutate('/families/me/primary-responsible', { method: 'DELETE' }, isMemberList, 'Primary removed.')
}
