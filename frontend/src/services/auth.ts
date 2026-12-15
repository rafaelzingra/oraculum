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

export async function getCurrentUser(): Promise<AuthResult> {
  try {
    const response = await fetch('/auth/me')
    if (!response.ok) return { ok: false, message: translate('auth.not_authenticated') }

    const user = (await response.json()) as AuthUser
    return { ok: true, message: translate('auth.authenticated'), user }
  } catch {
    return { ok: false, message: translate('common.api_unreachable') }
  }
}

export async function expireCookie(): Promise<AuthResult> {
  try {
    const response = await fetch('/auth/expire-cookie', { method: 'POST' })
    if (!response.ok) return { ok: false, message: translate('auth.cookie_expire_failed') }
    return { ok: true, message: translate('auth.cookie_expired') }
  } catch {
    return { ok: false, message: translate('common.api_unreachable') }
  }
}
