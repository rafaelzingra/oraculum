export type CalendarStatus = {
  connected: boolean
  reconnectRequired: boolean
  calendarName?: string
  connectedByEmail?: string
  notShared: string[]
  /** A conexão não tem a permissão de compartilhar: só reconectar resolve. */
  sharePermissionMissing?: boolean
}

/** `start` e `end` são YYYY-MM-DD se `allDay` (fim exclusivo), senão ISO-8601 com offset. */
export type CalendarEvent = {
  id: string
  title: string
  allDay: boolean
  start: string
  end: string
}

export type NewCalendarEvent = {
  title: string
  date: string
  allDay: boolean
  startTime?: string
  endTime?: string
  description?: string
}
