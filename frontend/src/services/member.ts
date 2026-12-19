import { memberGenders, type FamilyMember, type MemberGender } from '../types/member'
import { mutate } from './mutation'
import { translate } from '../i18n/translate'

function isMember(value: unknown): value is FamilyMember {
  return typeof value === 'object' && value !== null && 'id' in value && typeof value.id === 'string'
    && 'name' in value && typeof value.name === 'string'
    && 'responsible' in value && typeof value.responsible === 'boolean'
    && 'primary' in value && typeof value.primary === 'boolean'
    && 'gender' in value && typeof value.gender === 'string' && (memberGenders as readonly string[]).includes(value.gender)
    && (!('birthDate' in value) || value.birthDate === null || typeof value.birthDate === 'string')
}

async function readError(response: Response): Promise<string> {
  try {
    const body: unknown = await response.json()
    if (typeof body === 'object' && body !== null && 'error' in body && typeof body.error === 'string') {
      return body.error
    }
  } catch {
    return translate('member.request_failed')
  }
  return translate('member.request_failed')
}

export async function listFamilyMembers(): Promise<
  { ok: true; members: FamilyMember[] } | { ok: false; message: string; authExpired?: boolean }
> {
  try {
    const response = await fetch('/families/me/members')
    if (response.status === 401 || response.status === 403) {
      return { ok: false, message: translate('family.please_sign_in'), authExpired: true }
    }
    if (!response.ok) return { ok: false, message: await readError(response) }
    const members: unknown = await response.json()
    if (Array.isArray(members) && members.every(isMember)) return { ok: true, members }
    return { ok: false, message: translate('member.invalid_response') }
  } catch {
    return { ok: false, message: translate('common.api_unreachable') }
  }
}

export async function createFamilyMember(name: string, gender: MemberGender) {
  return mutate('/families/me/members', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, gender }),
    }, isMember, translate('member.created'))
}

export async function updateMemberResponsible(id: string, responsible: boolean) {
  return mutate(`/families/me/members/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ responsible }),
    }, (value): value is FamilyMember => isMember(value) && value.id === id, translate('member.responsibility_updated'))
}

export async function updateMemberName(id: string, name: string) {
  return mutate(`/families/me/members/${id}/name`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name }),
  }, (value): value is FamilyMember => isMember(value) && value.id === id, translate('member.updated'))
}

/** birthDate em YYYY-MM-DD, ou null para limpar. */
export async function updateMemberBirthDate(id: string, birthDate: string | null) {
  return mutate(`/families/me/members/${id}/birth-date`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ birthDate }),
  }, (value): value is FamilyMember => isMember(value) && value.id === id, translate('member.updated'))
}

export async function updateMemberGender(id: string, gender: MemberGender) {
  return mutate(`/families/me/members/${id}/gender`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ gender }),
  }, (value): value is FamilyMember => isMember(value) && value.id === id, translate('member.updated'))
}

export async function removeFamilyMember(id: string) {
  return mutate(`/families/me/members/${id}`, { method: 'DELETE' },
    (value): value is undefined => value === undefined, translate('member.removed'))
}

function isMemberList(value: unknown): value is FamilyMember[] {
  return Array.isArray(value) && value.every(isMember)
}

export async function selectPrimary(id: string) {
  return mutate(`/families/me/members/${id}/primary`, { method: 'PUT' }, isMemberList, translate('member.primary_updated'))
}

export async function clearPrimary() {
  return mutate('/families/me/primary-responsible', { method: 'DELETE' }, isMemberList, translate('member.primary_removed'))
}
