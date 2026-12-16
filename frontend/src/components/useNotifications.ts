import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useI18n } from '../i18n/I18nContext'
import { markReadInBatches } from '../services/notificationReads'
import { buildNotifications, loadNotificationData, type NotificationData } from '../services/notifications'

export type NotificationsStatus = 'loading' | 'ready' | 'error'

/**
 * Avisos do sino (Feature 047). Carrega ao montar, ao voltar à aba e quando `refresh` é chamado (abrir o painel);
 * a resposta mais recente vence. Os textos são montados a cada idioma sem reler as fontes. Marcar lido é otimista
 * e desfeito, por lote, se o servidor recusar.
 */
export function useNotifications(hasFamily: boolean) {
  const { language } = useI18n()
  const [status, setStatus] = useState<NotificationsStatus>('loading')
  const [data, setData] = useState<NotificationData | null>(null)
  const [localReads, setLocalReads] = useState<ReadonlySet<string>>(new Set())
  const [markFailed, setMarkFailed] = useState(false)
  const latest = useRef(0)
  const pending = useRef(new Set<string>())

  const refresh = useCallback(async () => {
    const request = ++latest.current
    const result = await loadNotificationData(hasFamily)
    if (request !== latest.current) return
    if (result.ok) {
      setData(result.data)
      setLocalReads(new Set(pending.current))
      setStatus('ready')
    } else {
      setStatus('error')
    }
  }, [hasFamily])

  const retry = useCallback(() => {
    setStatus('loading')
    void refresh()
  }, [refresh])

  useEffect(() => {
    void refresh()
    function onVisible() {
      if (document.visibilityState === 'visible') void refresh()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [refresh])

  const items = useMemo(() => {
    if (!data) return []
    return buildNotifications(data.sources, new Set([...data.readKeys, ...localReads]), data.now)
    // O idioma entra para remontar os textos; nenhuma leitura é refeita.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, localReads, language])

  const markRead = useCallback(async (keys: string[]) => {
    if (keys.length === 0) return
    setMarkFailed(false)
    for (const key of keys) pending.current.add(key)
    setLocalReads(new Set(pending.current))
    const failed = await markReadInBatches(keys)
    if (failed.length === 0) return
    for (const key of failed) pending.current.delete(key)
    setLocalReads(new Set(pending.current))
    setMarkFailed(true)
  }, [])

  const unread = items.filter((notice) => !notice.read)
  return { status, items, unread, markFailed, refresh, retry, markRead }
}
