import type { AuthResult, AuthUser } from '../types/auth'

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
    return body.error ?? 'The authentication request failed.'
  } catch {
    return 'The authentication request failed.'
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
    return { ok: true, message: 'Account created.', user }
  } catch {
    return { ok: false, message: 'API unreachable.' }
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
    return { ok: true, message: 'Signed in.' }
  } catch {
    return { ok: false, message: 'API unreachable.' }
  }
}

export async function getCurrentUser(): Promise<AuthResult> {
  try {
    const response = await fetch('/auth/me')
    if (!response.ok) return { ok: false, message: 'Not authenticated.' }

    const user = (await response.json()) as AuthUser
    return { ok: true, message: 'Authenticated.', user }
  } catch {
    return { ok: false, message: 'API unreachable.' }
  }
}

export async function expireCookie(): Promise<AuthResult> {
  try {
    const response = await fetch('/auth/expire-cookie', { method: 'POST' })
    if (!response.ok) return { ok: false, message: 'Could not expire the cookie.' }
    return { ok: true, message: 'Cookie expired.' }
  } catch {
    return { ok: false, message: 'API unreachable.' }
  }
}
