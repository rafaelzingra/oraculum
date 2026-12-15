import type { CalendarEvent, CalendarStatus, NewCalendarEvent, SpecialDate } from '../types/calendar'

const record = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null
const dateOnly = /^\d{4}-\d{2}-\d{2}$/
const dateTime = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/

function isStatus(value: unknown): value is CalendarStatus {
  return record(value) && typeof value.connected === 'boolean' && typeof value.reconnectRequired === 'boolean'
    && Array.isArray(value.notShared) && value.notShared.every((email) => typeof email === 'string')
}

function isEvent(value: unknown): value is CalendarEvent {
  return record(value) && typeof value.id === 'string' && typeof value.title === 'string'
    && typeof value.allDay === 'boolean' && typeof value.start === 'string' && typeof value.end === 'string'
    && (value.allDay ? dateOnly.test(value.start) && dateOnly.test(value.end)
      : dateTime.test(value.start) && dateTime.test(value.end))
}

async function errorCode(response: Response): Promise<string | null> {
  try {
    const body: unknown = await response.json()
    return record(body) && typeof body.code === 'string' ? body.code : null
  } catch {
    return null
  }
}

const signIn = { ok: false, message: 'Please sign in again.' } as const

export type StatusResult = { ok: true; status: CalendarStatus } | { ok: false; message: string }

export async function getCalendarStatus(): Promise<StatusResult> {
  try {
    const response = await fetch('/families/me/calendar')
    if (response.status === 401 || response.status === 403) return signIn
    if (!response.ok) return { ok: false, message: 'Could not load the calendar.' }
    const value: unknown = await response.json()
    return isStatus(value) ? { ok: true, status: value } : { ok: false, message: 'Invalid calendar response.' }
  } catch {
    return { ok: false, message: 'Could not load the calendar.' }
  }
}

export type ConnectResult = { ok: true; url: string } | { ok: false; message: string }

export async function getConnectUrl(): Promise<ConnectResult> {
  const failure = { ok: false, message: 'Could not connect Google Calendar. Try again.' } as const
  try {
    const response = await fetch('/families/me/calendar/connect')
    if (response.status === 401 || response.status === 403) return signIn
    if (response.status === 503 && await errorCode(response) === 'CALENDAR_NOT_CONFIGURED') {
      return { ok: false, message: 'Google Calendar is not set up yet. Ask the app admin.' }
    }
    if (!response.ok) return failure
    const value: unknown = await response.json()
    if (record(value) && typeof value.url === 'string' && value.url.startsWith('https://')) {
      return { ok: true, url: value.url }
    }
  } catch {
    // Sem resposta confiável: mostra a falha genérica.
  }
  return failure
}

export async function disconnectCalendar(): Promise<{ ok: boolean; message?: string }> {
  try {
    const response = await fetch('/families/me/calendar', { method: 'DELETE' })
    if (response.ok) return { ok: true }
    if (response.status === 401 || response.status === 403) return signIn
  } catch {
    // Cai na falha genérica abaixo.
  }
  return { ok: false, message: 'Could not disconnect. Try again.' }
}

export type EventsResult =
  | { ok: true; events: CalendarEvent[] }
  | { ok: false; message: string; reconnectRequired?: boolean; notConnected?: boolean }

export async function listCalendarEvents(from: string, to: string): Promise<EventsResult> {
  const failure = { ok: false, message: 'Could not load events. Try again.' } as const
  try {
    const response = await fetch(`/families/me/calendar/events?from=${from}&to=${to}`)
    if (response.status === 401 || response.status === 403) return signIn
    if (response.status === 409) return { ok: false, message: 'Reconnect Google Calendar.', reconnectRequired: true }
    if (response.status === 404) return { ok: false, message: 'Google Calendar is not connected.', notConnected: true }
    if (!response.ok) return failure
    const value: unknown = await response.json()
    if (Array.isArray(value) && value.every(isEvent)) return { ok: true, events: value }
  } catch {
    // Cai na falha genérica abaixo.
  }
  return failure
}

function isSpecialDate(value: unknown): value is SpecialDate {
  return record(value) && typeof value.date === 'string' && dateOnly.test(value.date)
    && (value.kind === 'BIRTHDAY' || value.kind === 'HOLIDAY') && typeof value.title === 'string'
}

export type SpecialDatesResult = { ok: true; dates: SpecialDate[] } | { ok: false; message: string }

/** Aniversários e feriados de [from, to): não depende da conexão com o Google. */
export async function listSpecialDates(from: string, to: string): Promise<SpecialDatesResult> {
  const failure = { ok: false, message: 'Could not load birthdays and holidays.' } as const
  try {
    const response = await fetch(`/families/me/calendar/special-dates?from=${from}&to=${to}`)
    if (!response.ok) return failure
    const value: unknown = await response.json()
    if (Array.isArray(value) && value.every(isSpecialDate)) return { ok: true, dates: value }
  } catch {
    // Cai na falha genérica abaixo.
  }
  return failure
}

export type CreateResult =
  | { ok: true; event: CalendarEvent }
  | { ok: false; message: string; reconnectRequired?: boolean }

export async function createCalendarEvent(event: NewCalendarEvent): Promise<CreateResult> {
  const failure = { ok: false, message: 'Could not save the event. Try again.' } as const
  try {
    const response = await fetch('/families/me/calendar/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(event),
    })
    if (response.status === 401 || response.status === 403) return signIn
    if (response.status === 409) return { ok: false, message: 'Reconnect Google Calendar.', reconnectRequired: true }
    if (response.status === 400) return { ok: false, message: 'Check the event data and try again.' }
    if (!response.ok) return failure
    const value: unknown = await response.json()
    if (isEvent(value)) return { ok: true, event: value }
  } catch {
    // Cai na falha genérica abaixo.
  }
  return failure
}

export type DeleteResult = { ok: true } | { ok: false; message: string; reconnectRequired?: boolean }

export async function deleteCalendarEvent(id: string): Promise<DeleteResult> {
  try {
    const response = await fetch(`/families/me/calendar/events/${encodeURIComponent(id)}`, { method: 'DELETE' })
    if (response.ok) return { ok: true }
    if (response.status === 401 || response.status === 403) return signIn
    if (response.status === 409) return { ok: false, message: 'Reconnect Google Calendar.', reconnectRequired: true }
  } catch {
    // Cai na falha genérica abaixo.
  }
  return { ok: false, message: 'Could not delete the event. Try again.' }
}
