import { translate } from '../i18n/translate'
import type { CalendarEvent, CalendarStatus, NewCalendarEvent, SpecialDate } from '../types/calendar'

const record = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null
const dateOnly = /^\d{4}-\d{2}-\d{2}$/
const dateTime = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/

/** `emoji` ausente (backend antigo) vale ""; o que não é texto invalida a resposta. */
const optionalEmoji = (value: Record<string, unknown>) => value.emoji === undefined || typeof value.emoji === 'string'
const withEmoji = <T extends object>(value: T): T & { emoji: string } =>
  ({ ...value, emoji: (value as { emoji?: string }).emoji ?? '' })

function isStatus(value: unknown): value is CalendarStatus {
  return record(value) && typeof value.connected === 'boolean' && typeof value.reconnectRequired === 'boolean'
    && Array.isArray(value.notShared) && value.notShared.every((email) => typeof email === 'string')
}

function isEvent(value: unknown): value is CalendarEvent {
  return record(value) && typeof value.id === 'string' && typeof value.title === 'string'
    && typeof value.allDay === 'boolean' && typeof value.start === 'string' && typeof value.end === 'string'
    && typeof value.description === 'string' && typeof value.done === 'boolean'
    && optionalEmoji(value) && (value.ref === undefined || typeof value.ref === 'string')
    && (value.note === undefined || typeof value.note === 'string')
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

const signIn = { get ok() { return false as const }, get message() { return translate('calendar.svc_signin') } }

export type StatusResult = { ok: true; status: CalendarStatus } | { ok: false; message: string }

export async function getCalendarStatus(): Promise<StatusResult> {
  try {
    const response = await fetch('/families/me/calendar')
    if (response.status === 401 || response.status === 403) return signIn
    if (!response.ok) return { ok: false, message: translate('calendar.svc_load_failed') }
    const value: unknown = await response.json()
    return isStatus(value) ? { ok: true, status: value } : { ok: false, message: translate('calendar.svc_invalid') }
  } catch {
    return { ok: false, message: translate('calendar.svc_load_failed') }
  }
}

export type ConnectResult = { ok: true; url: string } | { ok: false; message: string }

export async function getConnectUrl(): Promise<ConnectResult> {
  const failure = { ok: false, message: translate('calendar.callback_failed') } as const
  try {
    const response = await fetch('/families/me/calendar/connect')
    if (response.status === 401 || response.status === 403) return signIn
    if (response.status === 503 && await errorCode(response) === 'CALENDAR_NOT_CONFIGURED') {
      return { ok: false, message: translate('calendar.svc_not_configured') }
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
  return { ok: false, message: translate('calendar.disconnect_failed') }
}

export type EventsResult =
  | { ok: true; events: CalendarEvent[] }
  | { ok: false; message: string; reconnectRequired?: boolean; notConnected?: boolean }

export async function listCalendarEvents(from: string, to: string): Promise<EventsResult> {
  const failure = { ok: false, message: translate('calendar.events_failed') } as const
  try {
    const response = await fetch(`/families/me/calendar/events?from=${from}&to=${to}`)
    if (response.status === 401 || response.status === 403) return signIn
    if (response.status === 409) return { ok: false, message: translate('calendar.svc_reconnect'), reconnectRequired: true }
    if (response.status === 404) return { ok: false, message: translate('calendar.svc_not_connected'), notConnected: true }
    if (!response.ok) return failure
    const value: unknown = await response.json()
    if (Array.isArray(value) && value.every(isEvent)) return { ok: true, events: value.map(withEmoji) }
  } catch {
    // Cai na falha genérica abaixo.
  }
  return failure
}

function isSpecialDate(value: unknown): value is SpecialDate {
  return record(value) && typeof value.date === 'string' && dateOnly.test(value.date)
    && (value.kind === 'BIRTHDAY' || value.kind === 'HOLIDAY') && typeof value.title === 'string'
    && optionalEmoji(value) && (value.ref === undefined || typeof value.ref === 'string')
    && (value.note === undefined || typeof value.note === 'string')
}

export type SpecialDatesResult = { ok: true; dates: SpecialDate[] } | { ok: false; message: string }

/** Aniversários e feriados de [from, to): não depende da conexão com o Google. */
export async function listSpecialDates(from: string, to: string): Promise<SpecialDatesResult> {
  const failure = { ok: false, message: translate('calendar.svc_special_failed') } as const
  try {
    const response = await fetch(`/families/me/calendar/special-dates?from=${from}&to=${to}`)
    if (!response.ok) return failure
    const value: unknown = await response.json()
    if (Array.isArray(value) && value.every(isSpecialDate)) return { ok: true, dates: value.map(withSpecialDefaults) }
  } catch {
    // Cai na falha genérica abaixo.
  }
  return failure
}

export type CreateResult =
  | { ok: true; event: CalendarEvent }
  | { ok: false; message: string; reconnectRequired?: boolean }

export async function createCalendarEvent(event: NewCalendarEvent): Promise<CreateResult> {
  const failure = { ok: false, message: translate('calendar.svc_save_failed') } as const
  try {
    const response = await fetch('/families/me/calendar/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(event),
    })
    if (response.status === 401 || response.status === 403) return signIn
    if (response.status === 409) return { ok: false, message: translate('calendar.svc_reconnect'), reconnectRequired: true }
    if (response.status === 400) return { ok: false, message: translate('calendar.svc_check_event') }
    if (!response.ok) return failure
    const value: unknown = await response.json()
    if (isEvent(value)) return { ok: true, event: withEmoji(value) }
  } catch {
    // Cai na falha genérica abaixo.
  }
  return failure
}

export type UpdateResult =
  | { ok: true; event: CalendarEvent }
  | { ok: false; message: string; reconnectRequired?: boolean; notFound?: boolean }

async function patchedEvent(url: string, init: RequestInit, failed: string, invalid?: string): Promise<UpdateResult> {
  try {
    const response = await fetch(url, init)
    if (response.status === 401 || response.status === 403) return signIn
    if (response.status === 409) return { ok: false, message: translate('calendar.svc_reconnect'), reconnectRequired: true }
    if (response.status === 404 && await errorCode(response) === 'EVENT_NOT_FOUND') {
      return { ok: false, message: translate('calendar.event_not_found'), notFound: true }
    }
    if (response.status === 400 && invalid) return { ok: false, message: invalid }
    if (response.ok) {
      const value: unknown = await response.json()
      if (isEvent(value)) return { ok: true, event: withEmoji(value) }
    }
  } catch {
    // Cai na falha genérica abaixo.
  }
  return { ok: false, message: failed }
}

const eventUrl = (id: string) => `/families/me/calendar/events/${encodeURIComponent(id)}`

/** Edição completa do compromisso (`PUT`); o corpo é o mesmo da criação. */
export function updateCalendarEvent(id: string, event: NewCalendarEvent): Promise<UpdateResult> {
  return patchedEvent(eventUrl(id), {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(event),
  }, translate('calendar.update_failed'), translate('calendar.svc_check_event'))
}

/** Marca ou desmarca o compromisso como feito. */
export function setCalendarEventDone(id: string, done: boolean): Promise<UpdateResult> {
  return patchedEvent(`${eventUrl(id)}/done`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ done }),
  }, translate('calendar.done_failed'))
}

export type DeleteResult = { ok: true } | { ok: false; message: string; reconnectRequired?: boolean }

export async function deleteCalendarEvent(id: string): Promise<DeleteResult> {
  try {
    const response = await fetch(`/families/me/calendar/events/${encodeURIComponent(id)}`, { method: 'DELETE' })
    if (response.ok) return { ok: true }
    if (response.status === 401 || response.status === 403) return signIn
    if (response.status === 409) return { ok: false, message: translate('calendar.svc_reconnect'), reconnectRequired: true }
  } catch {
    // Cai na falha genérica abaixo.
  }
  return { ok: false, message: translate('calendar.svc_delete_failed') }
}

const withSpecialDefaults = (value: SpecialDate): SpecialDate =>
  ({ ...value, emoji: value.emoji ?? '', ref: value.ref ?? value.title, note: value.note ?? '' })

export type SaveNoteResult = { ok: true; note: string } | { ok: false; message: string }

/** Grava (ou, com texto vazio, apaga) a anotação da família numa data especial. */
export async function saveSpecialDateNote(item: Pick<SpecialDate, 'date' | 'kind' | 'ref'>, note: string): Promise<SaveNoteResult> {
  try {
    const response = await fetch('/families/me/calendar/special-dates/note', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ date: item.date, kind: item.kind, ref: item.ref, note }),
    })
    if (response.ok) {
      const value: unknown = await response.json()
      return { ok: true, note: record(value) && typeof value.note === 'string' ? value.note : note.trim() }
    }
  } catch {
    // Cai na falha genérica abaixo.
  }
  return { ok: false, message: translate('calendar.svc_note_failed') }
}
