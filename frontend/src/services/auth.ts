import type { AuthResult, AuthUser } from '../types/auth'
import { translate } from '../i18n/translate'

export async function sessionStatus(): Promise<'authenticated' | 'expired' | 'unknown'> {
  try {
    const response = await fetch('/auth/me')
    if (response.ok) return 'authenticated'
    if (response.status === 401 || response.status === 403) return 'expired'
    return 'unknown'
  } catch {
    return 'unknown'
  }
}

async function readError(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { error?: string }
    return body.error ?? translate('auth.request_failed')
  } catch {
    return translate('auth.request_failed')
  }
}

export async function register(email: string, password: string): Promise<AuthResult> {
  try {
    const response = await fetch('/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })
    if (!response.ok) return { ok: false, message: await readError(response) }

    const user = (await response.json()) as AuthUser
    return { ok: true, message: translate('auth.account_created'), user }
  } catch {
    return { ok: false, message: translate('common.api_unreachable') }
  }
}

export async function login(email: string, password: string): Promise<AuthResult> {
  try {
    const response = await fetch('/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })
    if (!response.ok) return { ok: false, message: await readError(response) }
    return { ok: true, message: translate('auth.signed_in') }
  } catch {
    return { ok: false, message: translate('common.api_unreachable') }
  }
}

/** Limite da consulta da sessão e da família quando há lista guardada para abrir: além disso vale "sem sinal" (Feature 077, R14). */
export const SESSION_TIMEOUT_MS = 4000

/** Sem `timeoutMs` espera a resposta: a primeira chamada do dia pode demorar (partida da Lambda e do Neon). */
export async function getCurrentUser(timeoutMs?: number): Promise<AuthResult> {
  let response: Response
  try {
    response = await fetch('/auth/me', timeoutMs === undefined ? undefined : { signal: AbortSignal.timeout(timeoutMs) })
  } catch {
    return { ok: false, message: translate('common.api_unreachable'), unreachable: true }
  }
  try {
    if (!response.ok) {
      return { ok: false, message: translate('auth.not_authenticated'), authExpired: response.status === 401 || response.status === 403 }
    }
    const user = (await response.json()) as AuthUser
    return { ok: true, message: translate('auth.authenticated'), user }
  } catch {
    return { ok: false, message: translate('common.api_unreachable'), unreachable: true }
  }
}

export async function signOut(): Promise<AuthResult> {
  try {
    const response = await fetch('/auth/logout', { method: 'POST' })
    if (!response.ok) return { ok: false, message: translate('auth.sign_out_failed') }
    return { ok: true, message: '' }
  } catch {
    return { ok: false, message: translate('common.api_unreachable') }
  }
}
