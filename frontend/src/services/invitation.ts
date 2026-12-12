import type { FamilyUser, GeneratedInvitation, Loaded } from '../types/invitation'

const record = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null
const isIso = (value: unknown): value is string => typeof value === 'string' && !Number.isNaN(Date.parse(value))

/** Link do convite: o token vai no fragmento, que não chega ao servidor nem ao Referer (Solutions, K2). */
export function invitationLink(token: string): string {
  return `${window.location.origin}/#invite=${token}`
}

export function formatExpiry(expiresAt: string): string {
  return new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(expiresAt))
}

async function load<T>(url: string, parse: (value: unknown) => T | null, failure: string): Promise<Loaded<T>> {
  try {
    const response = await fetch(url)
    if (response.status === 401 || response.status === 403) return { ok: false, message: 'Please sign in again.', authExpired: true }
    if (!response.ok) return { ok: false, message: failure }
    const value = parse(await response.json())
    return value === null ? { ok: false, message: failure } : { ok: true, value }
  } catch {
    return { ok: false, message: failure }
  }
}

export function listFamilyUsers(): Promise<Loaded<FamilyUser[]>> {
  return load('/families/me/users', (value) => Array.isArray(value)
    && value.every((user) => record(user) && typeof user.email === 'string')
    ? value.map((user) => ({ email: (user as { email: string }).email })) : null,
  'Could not load who has access.')
}

/** `null` quando não há convite ativo; erro nunca vira "sem convite" (Spec, Interface). */
export function getActiveInvitation(): Promise<Loaded<{ expiresAt: string } | null>> {
  return load('/families/me/invitations/active', (value) => {
    if (!record(value) || !('invitation' in value)) return null
    if (value.invitation === null) return { invitation: null }
    return record(value.invitation) && isIso(value.invitation.expiresAt) ? { invitation: { expiresAt: value.invitation.expiresAt } } : null
  }, 'Could not load the invitation.').then((result) => result.ok ? { ok: true, value: result.value.invitation } : result)
}

export type GenerateResult =
  | { outcome: 'success'; value: GeneratedInvitation }
  | { outcome: 'full' }
  | { outcome: 'failed'; message: string; authExpired?: boolean }

export async function createInvitation(): Promise<GenerateResult> {
  try {
    const response = await fetch('/families/me/invitations', { method: 'POST' })
    if (response.status === 401 || response.status === 403) return { outcome: 'failed', message: 'Please sign in again.', authExpired: true }
    if (response.status === 409) {
      const body: unknown = await response.json().catch(() => null)
      if (record(body) && body.code === 'FAMILY_FULL') return { outcome: 'full' }
    }
    if (response.status === 201) {
      const body: unknown = await response.json()
      if (record(body) && typeof body.token === 'string' && /^[A-Za-z0-9_-]{43}$/.test(body.token) && isIso(body.expiresAt)) {
        return { outcome: 'success', value: { token: body.token, expiresAt: body.expiresAt } }
      }
    }
  } catch {
    // Sem resposta confiável: a tela recarrega o convite ativo em vez de supor o resultado.
  }
  return { outcome: 'failed', message: 'Could not create the invitation link.' }
}
