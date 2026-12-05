import type { Family, FamilyResult } from '../types/family'

async function readError(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { error?: string }
    return body.error ?? 'The family request failed.'
  } catch {
    return 'The family request failed.'
  }
}

export async function getCurrentFamily(): Promise<FamilyResult> {
  try {
    const response = await fetch('/families/me')
    if (response.status === 404) {
      return { ok: true, message: 'No family created yet.' }
    }
    if (!response.ok) return { ok: false, message: await readError(response) }

    const family = (await response.json()) as Family
    return { ok: true, message: 'Family found.', family }
  } catch {
    return { ok: false, message: 'API unreachable.' }
  }
}

export async function createFamily(name: string): Promise<FamilyResult> {
  try {
    const response = await fetch('/families', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    })
    if (!response.ok) return { ok: false, message: await readError(response) }

    const family = (await response.json()) as Family
    return { ok: true, message: 'Family created.', family }
  } catch {
    return { ok: false, message: 'API unreachable.' }
  }
}
