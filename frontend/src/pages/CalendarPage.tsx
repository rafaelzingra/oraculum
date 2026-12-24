import { useCallback, useEffect, useState } from 'react'
import { disconnectCalendar, getCalendarStatus, getConnectUrl } from '../services/calendar'
import type { CalendarStatus } from '../types/calendar'
import { Button, Message, Panel, type MessageTone } from '../components/Visual'
import { FamilyCalendar } from '../components/FamilyCalendar'
import { DayWithoutGoogle } from '../components/DayWithoutGoogle'
import { calendarDestination, type CalendarDestination } from '../services/calendarDates'
import { useI18n } from '../i18n/I18nContext'
import { translate } from '../i18n/translate'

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
    ? { tone: 'error', text: translate('calendar.callback_failed') }
    : { tone: 'success', text: translate('calendar.connected') }
}

export function CalendarPage() {
  const { t } = useI18n()
  const [status, setStatus] = useState<CalendarStatus | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [notice, setNotice] = useState<Notice | null>(null)
  const [busy, setBusy] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [destination, setDestination] = useState<CalendarDestination | null>(null)

  // Feature 060: o aviso do sino chega pelo endereço, que é limpo para recarregar ou voltar não reabrir a janela.
  useEffect(() => {
    function takeDestination() {
      const { hash, pathname, search } = window.location
      if (!hash.startsWith('#calendar?')) return
      window.history.replaceState(window.history.state, '', `${pathname}${search}#calendar`)
      setDestination(calendarDestination(hash))
    }
    takeDestination()
    window.addEventListener('hashchange', takeDestination)
    return () => window.removeEventListener('hashchange', takeDestination)
  }, [])

  const closeDestination = useCallback(() => setDestination(null), [])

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
      setNotice({ tone: 'success', text: t('calendar.disconnected') })
    } else setNotice({ tone: 'error', text: result.message ?? t('calendar.disconnect_failed') })
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <h1><span className="page-emoji" aria-hidden="true">📅</span>{t('calendar.title')}</h1>
        </div>
      </div>
      {notice && <Message tone={notice.tone}>{notice.text}</Message>}
      {!status && !loadError && <Message>{t('calendar.loading')}</Message>}
      {loadError && (
        <div className="calendar-error">
          <Message tone="error">{loadError}</Message>
          <Button type="button" variant="secondary" onClick={() => { setLoadError(null); setAttempt((n) => n + 1) }}>
            {t('calendar.try_again')}
          </Button>
        </div>
      )}
      {status && !status.connected && (
        <Panel>
          <h2>{t('calendar.connect_title')}</h2>
          <p className="subtitle">{t('calendar.connect_hint')}</p>
          <Button type="button" disabled={busy} onClick={() => void connect()}>{t('calendar.connect')}</Button>
        </Panel>
      )}
      {status?.connected && status.reconnectRequired && (
        <Panel>
          <Message tone="warning">{t('calendar.reconnect_notice')}</Message>
          <Button type="button" disabled={busy} onClick={() => void connect()}>{t('calendar.reconnect')}</Button>
        </Panel>
      )}
      {status?.connected && !status.reconnectRequired && (
        <FamilyCalendar onReconnect={markReconnect} destination={destination} onDestinationClosed={closeDestination} />
      )}
      {destination && status && (!status.connected || status.reconnectRequired) && (
        <DayWithoutGoogle day={destination.day} onClose={closeDestination}
          hint={t(status.connected ? 'calendar.reconnect_notice' : 'calendar.connect_hint')} />
      )}
      {status?.connected && status.notShared.length > 0 && (
        <Message tone="warning">{t('calendar.not_shared', { names: status.notShared.join(', ') })}</Message>
      )}
      {status?.connected && !status.reconnectRequired && status.sharePermissionMissing && (
        <div className="calendar-error">
          <Message tone="warning">{t('calendar.share_denied')}</Message>
          <Button type="button" disabled={busy} onClick={() => void connect()}>{t('calendar.reconnect')}</Button>
        </div>
      )}
      {status?.connected && (
        <footer className="calendar-footer">
          <p>
            {status.connectedByEmail ? t('calendar.footer', { email: status.connectedByEmail }) : t('calendar.footer_plain')}
            {' · '}
            <button type="button" className="link-button" disabled={busy} onClick={() => void disconnect()}>{t('calendar.disconnect')}</button>
          </p>
        </footer>
      )}
    </>
  )
}
