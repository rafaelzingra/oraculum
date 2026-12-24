import type { FamilyUser, GeneratedInvitation, Loaded } from '../types/invitation'
import { getLanguage } from '../i18n/currentLanguage'
import { translate } from '../i18n/translate'

const record = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null
const isIso = (value: unknown): value is string => typeof value === 'string' && !Number.isNaN(Date.parse(value))

/** Link do convite: o token vai no fragmento, que não chega ao servidor nem ao Referer (Solutions, K2). */
export function invitationLink(token: string): string {
  return `${window.location.origin}/#invite=${token}`
}

export function formatExpiry(expiresAt: string): string {
  return new Intl.DateTimeFormat(getLanguage() === 'en' ? 'en-US' : 'pt-BR', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(expiresAt))
}

async function load<T>(url: string, parse: (value: unknown) => T | null, failure: string): Promise<Loaded<T>> {
  try {
    const response = await fetch(url)
    if (response.status === 401 || response.status === 403) return { ok: false, message: translate('family.please_sign_in'), authExpired: true }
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
  translate('invite.load_access_failed'))
}

/** `null` quando não há convite ativo; erro nunca vira "sem convite" (Spec, Interface). */
export function getActiveInvitation(): Promise<Loaded<{ expiresAt: string } | null>> {
  return load('/families/me/invitations/active', (value) => {
    if (!record(value) || !('invitation' in value)) return null
    if (value.invitation === null) return { invitation: null }
    return record(value.invitation) && isIso(value.invitation.expiresAt) ? { invitation: { expiresAt: value.invitation.expiresAt } } : null
  }, translate('invite.load_failed')).then((result) => result.ok ? { ok: true, value: result.value.invitation } : result)
}

export type GenerateResult =
  | { outcome: 'success'; value: GeneratedInvitation }
  | { outcome: 'full' }
  | { outcome: 'failed'; message: string; authExpired?: boolean }

export async function createInvitation(): Promise<GenerateResult> {
  try {
    const response = await fetch('/families/me/invitations', { method: 'POST' })
    if (response.status === 401 || response.status === 403) return { outcome: 'failed', message: translate('family.please_sign_in'), authExpired: true }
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
  return { outcome: 'failed', message: translate('invite.create_failed') }
}

const PENDING_INVITE = 'oraculum.pendingInvite'
const TOKEN = /^[A-Za-z0-9_-]{1,128}$/

/**
 * Move o token de `#invite=<token>` para o `sessionStorage` e troca o endereço por `#invite`,
 * tirando o token da barra e do histórico (Solutions, Link e roteamento). Devolve o convite pendente.
 */
export function capturePendingInvite(): string | null {
  const hash = window.location.hash
  if (hash.startsWith('#invite=')) {
    const token = decodeURIComponent(hash.slice('#invite='.length))
    if (TOKEN.test(token)) sessionStorage.setItem(PENDING_INVITE, token)
    window.history.replaceState(window.history.state, '', `${window.location.pathname}${window.location.search}#invite`)
  }
  return sessionStorage.getItem(PENDING_INVITE)
}

export function clearPendingInvite(): void {
  sessionStorage.removeItem(PENDING_INVITE)
  if (window.location.hash === '#invite') {
    window.history.replaceState(window.history.state, '', `${window.location.pathname}${window.location.search}#settings/family`)
  }
}

export type LookupResult =
  | { outcome: 'valid'; familyName: string; expiresAt: string }
  | { outcome: 'invalid' }
  | { outcome: 'failed' }

export async function lookupInvitation(token: string): Promise<LookupResult> {
  try {
    const response = await fetch('/families/invitations/lookup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
    })
    if (response.status === 404) return { outcome: 'invalid' }
    if (response.ok) {
      const body: unknown = await response.json()
      if (record(body) && typeof body.familyName === 'string' && isIso(body.expiresAt)) {
        return { outcome: 'valid', familyName: body.familyName, expiresAt: body.expiresAt }
      }
    }
  } catch {
    // Sem resposta: a tela oferece tentar de novo.
  }
  return { outcome: 'failed' }
}

export const invitationMessages = {
  INVITATION_INVALID: 'invite.invalid',
  ALREADY_IN_FAMILY: 'invite.already_in_family',
  FAMILY_FULL: 'invite.family_full',
} as const

type Family = { id: string; name: string }

export type AcceptResult =
  | { outcome: 'success'; value: Family }
  | { outcome: 'rejected'; message: string }
  | { outcome: 'unknown'; authExpired: boolean }

/** Resultado no padrão de `mutation.ts`: só códigos conhecidos viram recusa; o resto é desconhecido. */
export async function acceptInvitation(token: string): Promise<AcceptResult> {
  try {
    const response = await fetch('/families/invitations/accept', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
    })
    if (response.status === 401 || response.status === 403) return { outcome: 'unknown', authExpired: true }
    const body: unknown = await response.json()
    if (response.ok && record(body) && typeof body.id === 'string' && typeof body.name === 'string') {
      return { outcome: 'success', value: { id: body.id, name: body.name } }
    }
    if ((response.status === 404 || response.status === 409) && record(body)
      && typeof body.code === 'string' && body.code in invitationMessages) {
      return { outcome: 'rejected', message: translate(invitationMessages[body.code as keyof typeof invitationMessages]) }
    }
  } catch {
    // Falha de rede ou corpo inválido: a tela consulta GET /families/me antes de concluir.
  }
  return { outcome: 'unknown', authExpired: false }
}

/** Invalida o convite ativo; `204` também quando não havia convite (Solutions, Contrato da API). */
export async function revokeInvitation(): Promise<{ ok: true } | { ok: false; message: string }> {
  try {
    const response = await fetch('/families/me/invitations/active', { method: 'DELETE' })
    if (response.status === 204) return { ok: true }
    if (response.status === 401 || response.status === 403) return { ok: false, message: translate('family.please_sign_in') }
  } catch {
    // Sem resposta: a tela recarrega o convite ativo para mostrar o estado real.
  }
  return { ok: false, message: translate('invite.revoke_failed') }
}
