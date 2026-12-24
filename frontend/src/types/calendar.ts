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
  description: string
  done: boolean
  /** Emoji da lista fixa, ou "" (sem emoji: o padrão do tipo). */
  emoji: string
}

export type NewCalendarEvent = {
  title: string
  date: string
  allDay: boolean
  startTime?: string
  endTime?: string
  description?: string
  /** Ausente = sem emoji (no `PUT` remove o emoji). */
  emoji?: string
}

/** Aniversário de membro ou feriado nacional, só leitura; `date` é YYYY-MM-DD. */
export type SpecialDate = {
  date: string
  kind: 'BIRTHDAY' | 'HOLIDAY'
  title: string
  /** Feriado: emoji do backend; aniversário: "". */
  emoji: string
  /** Chave do feriado ou id do membro (aniversário). */
  ref: string
  /** Anotação da família para esta data; "" quando não há. */
  note: string
}

/** Conta a pagar recorrente: vence todo mês no `dueDay` (1 a 31). */
export type BillReminder = {
  id: string
  name: string
  dueDay: number
}

export type NewBillReminder = {
  name: string
  dueDay: number
}
