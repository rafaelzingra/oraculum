import type { BillReminder, NewBillReminder } from '../types/calendar'

const URL = '/families/me/bill-reminders'
const record = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null
const signIn = { ok: false, message: 'Please sign in again.' } as const

function isBill(value: unknown): value is BillReminder {
  return record(value) && typeof value.id === 'string' && typeof value.name === 'string'
    && typeof value.dueDay === 'number' && Number.isInteger(value.dueDay) && value.dueDay >= 1 && value.dueDay <= 31
}

async function errorCode(response: Response): Promise<string | null> {
  try {
    const body: unknown = await response.json()
    return record(body) && typeof body.code === 'string' ? body.code : null
  } catch {
    return null
  }
}

export type BillListResult = { ok: true; bills: BillReminder[] } | { ok: false; message: string }

export async function listBillReminders(): Promise<BillListResult> {
  const failure = { ok: false, message: 'Could not load bills.' } as const
  try {
    const response = await fetch(URL)
    if (response.status === 401 || response.status === 403) return signIn
    if (!response.ok) return failure
    const value: unknown = await response.json()
    if (Array.isArray(value) && value.every(isBill)) return { ok: true, bills: value }
  } catch {
    // Cai na falha genérica abaixo.
  }
  return failure
}

export type BillSaveResult =
  | { ok: true; bill: BillReminder }
  | { ok: false; message: string; notFound?: boolean }

async function save(url: string, method: 'POST' | 'PUT', bill: NewBillReminder): Promise<BillSaveResult> {
  const failure = { ok: false, message: 'Could not save the bill. Try again.' } as const
  try {
    const response = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(bill),
    })
    if (response.status === 401 || response.status === 403) return signIn
    if (response.status === 400) return { ok: false, message: 'Check the bill data and try again.' }
    if (response.status === 404) return { ok: false, message: 'This bill no longer exists.', notFound: true }
    if (response.status === 409 && await errorCode(response) === 'BILL_LIMIT_REACHED') {
      return { ok: false, message: 'You can have up to 100 bills.' }
    }
    if (!response.ok) return failure
    const value: unknown = await response.json()
    if (isBill(value)) return { ok: true, bill: value }
  } catch {
    // Cai na falha genérica abaixo.
  }
  return failure
}

export const createBillReminder = (bill: NewBillReminder) => save(URL, 'POST', bill)

export const updateBillReminder = (id: string, bill: NewBillReminder) =>
  save(`${URL}/${encodeURIComponent(id)}`, 'PUT', bill)

export async function deleteBillReminder(id: string): Promise<{ ok: boolean; message?: string; notFound?: boolean }> {
  try {
    const response = await fetch(`${URL}/${encodeURIComponent(id)}`, { method: 'DELETE' })
    if (response.ok) return { ok: true }
    if (response.status === 401 || response.status === 403) return signIn
    if (response.status === 404) return { ok: false, message: 'This bill no longer exists.', notFound: true }
  } catch {
    // Cai na falha genérica abaixo.
  }
  return { ok: false, message: 'Could not delete the bill. Try again.' }
}
