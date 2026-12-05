import type { FamilyMember, FamilyMemberResult } from '../types/member'

async function readError(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { error?: string }
    return body.error ?? 'The member request failed.'
  } catch {
    return 'The member request failed.'
  }
}

export async function listFamilyMembers(): Promise<{ ok: boolean; message: string; members: FamilyMember[] }> {
  try {
    const response = await fetch('/families/me/members')
    if (!response.ok) return { ok: false, message: await readError(response), members: [] }
    const members = (await response.json()) as FamilyMember[]
    return { ok: true, message: 'Members loaded.', members }
  } catch {
    return { ok: false, message: 'API unreachable.', members: [] }
  }
}

export async function createFamilyMember(name: string): Promise<FamilyMemberResult> {
  try {
    const response = await fetch('/families/me/members', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    })
    if (!response.ok) return { ok: false, message: await readError(response) }
    const member = (await response.json()) as FamilyMember
    return { ok: true, message: 'Member created.', member }
  } catch {
    return { ok: false, message: 'API unreachable.' }
  }
}

export async function updateMemberResponsible(id: string, responsible: boolean): Promise<FamilyMemberResult> {
  try {
    const response = await fetch(`/families/me/members/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ responsible }),
    })
    if (!response.ok) return { ok: false, message: await readError(response) }
    const member = (await response.json()) as FamilyMember
    return { ok: true, message: 'Responsibility updated.', member }
  } catch {
    return { ok: false, message: 'API unreachable.' }
  }
}

export async function removeFamilyMember(id: string): Promise<{ ok: boolean; message: string }> {
  try {
    const response = await fetch(`/families/me/members/${id}`, { method: 'DELETE' })
    if (!response.ok) return { ok: false, message: await readError(response) }
    return { ok: true, message: 'Member removed.' }
  } catch {
    return { ok: false, message: 'API unreachable.' }
  }
}
