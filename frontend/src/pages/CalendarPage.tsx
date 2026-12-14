import { useCallback, useEffect, useState } from 'react'
import { disconnectCalendar, getCalendarStatus, getConnectUrl } from '../services/calendar'
import type { CalendarStatus } from '../types/calendar'
import { Button, Message, Panel, type MessageTone } from '../components/Visual'
import { FamilyCalendar } from '../components/FamilyCalendar'

type Notice = { tone: MessageTone; text: string }

/** Lê e limpa o retorno do callback do Google (`?calendarConnected=1` ou `?calendarError=1`). */
function takeCallbackNotice(): Notice | null {
  const params = new URLSearchParams(window.location.search)
  const connected = params.has('calendarConnected')
  const failed = params.has('calendarError')
  if (!connected && !failed) return null
  params.delete('calendarConnected')
  params.delete('calendarError')
  const query = params.toString()
  window.history.replaceState(null, '', `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`)
  return failed
    ? { tone: 'error', text: 'Could not connect Google Calendar. Try again.' }
    : { tone: 'success', text: 'Google Calendar connected.' }
}

export function CalendarPage() {
  const [status, setStatus] = useState<CalendarStatus | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [notice, setNotice] = useState<Notice | null>(null)
  const [busy, setBusy] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const returned = takeCallbackNotice()
    if (returned) setNotice(returned)
  }, [])

  useEffect(() => {
    let active = true
    void getCalendarStatus().then((result) => {
      if (!active) return
      if (result.ok) {
        setStatus(result.status)
        setLoadError(null)
      } else setLoadError(result.message)
    })
    return () => { active = false }
  }, [attempt])

  const markReconnect = useCallback(() => {
    setStatus((current) => (current ? { ...current, connected: true, reconnectRequired: true } : current))
  }, [])

  async function connect() {
    if (busy) return
    setBusy(true)
    setNotice(null)
    const result = await getConnectUrl()
    if (result.ok) {
      window.location.assign(result.url)
      return
    }
    setNotice({ tone: 'error', text: result.message })
    setBusy(false)
  }

  async function disconnect() {
    if (busy) return
    setBusy(true)
    const result = await disconnectCalendar()
    setBusy(false)
    if (result.ok) {
      setStatus({ connected: false, reconnectRequired: false, notShared: [] })
      setNotice({ tone: 'success', text: 'Google Calendar disconnected.' })
    } else setNotice({ tone: 'error', text: result.message ?? 'Could not disconnect. Try again.' })
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Calendar</h1>
          <p className="subtitle">Your family's shared Google Calendar.</p>
        </div>
      </div>
      {notice && <Message tone={notice.tone}>{notice.text}</Message>}
      {!status && !loadError && <Message>Loading calendar...</Message>}
      {loadError && (
        <div className="calendar-error">
          <Message tone="error">{loadError}</Message>
          <Button type="button" variant="secondary" onClick={() => { setLoadError(null); setAttempt((n) => n + 1) }}>
            Try again
          </Button>
        </div>
      )}
      {status && !status.connected && (
        <Panel>
          <h2>Connect Google Calendar</h2>
          <p className="subtitle">
            Create a calendar for your family in your Google account and share it with everyone here.
            Events stay in Google; Oraculum only reads and adds them.
          </p>
          <Button type="button" disabled={busy} onClick={() => void connect()}>Connect Google Calendar</Button>
        </Panel>
      )}
      {status?.connected && status.reconnectRequired && (
        <Panel>
          <Message tone="warning">Reconnect Google Calendar to see and add events.</Message>
          <Button type="button" disabled={busy} onClick={() => void connect()}>Reconnect</Button>
        </Panel>
      )}
      {status?.connected && !status.reconnectRequired && <FamilyCalendar onReconnect={markReconnect} />}
      {status?.connected && (
        <Panel className="calendar-connection">
          <h2>Connection</h2>
          {status.calendarName && <p>Calendar: <strong>{status.calendarName}</strong></p>}
          {status.connectedByEmail && <p>Connected by {status.connectedByEmail}</p>}
          {status.notShared.length > 0 && (
            <Message tone="warning">Not shared yet: {status.notShared.join(', ')}</Message>
          )}
          {!status.reconnectRequired && status.sharePermissionMissing && (
            <div className="calendar-error">
              <Message tone="warning">
                Google did not allow sharing. Reconnect and allow Oraculum to manage sharing of this calendar.
              </Message>
              <Button type="button" disabled={busy} onClick={() => void connect()}>Reconnect</Button>
            </div>
          )}
          <Button type="button" variant="danger" disabled={busy} onClick={() => void disconnect()}>Disconnect</Button>
        </Panel>
      )}
    </>
  )
}
