import { useCallback, useEffect, useRef, useState } from 'react'
import { useLanguageChange } from '../i18n/useLanguageChange'
import { markReadInBatches } from '../services/notificationReads'
import { loadNotifications, type AppNotification } from '../services/notifications'

export type NotificationsStatus = 'loading' | 'ready' | 'error'

/**
 * Avisos do sino (Feature 047). Carrega ao montar, ao voltar à aba e quando `refresh` é chamado (abrir o painel);
 * a resposta mais recente vence. Marcar lido é otimista e desfeito, por lote, se o servidor recusar.
 */
export function useNotifications(hasFamily: boolean) {
  const [status, setStatus] = useState<NotificationsStatus>('loading')
  const [items, setItems] = useState<AppNotification[]>([])
  const [markFailed, setMarkFailed] = useState(false)
  const latest = useRef(0)
  const optimistic = useRef(new Set<string>())

  const refresh = useCallback(async () => {
    const request = ++latest.current
    const result = await loadNotifications(hasFamily)
    if (request !== latest.current) return
    if (result.ok) {
      setItems(result.notifications.map((notice) => (optimistic.current.has(notice.key) ? { ...notice, read: true } : notice)))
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

  useLanguageChange(() => void refresh())

  const markRead = useCallback(async (keys: string[]) => {
    if (keys.length === 0) return
    setMarkFailed(false)
    for (const key of keys) optimistic.current.add(key)
    const marked = new Set(keys)
    setItems((current) => current.map((notice) => (marked.has(notice.key) ? { ...notice, read: true } : notice)))
    const failed = await markReadInBatches(keys)
    if (failed.length === 0) return
    const undone = new Set(failed)
    for (const key of failed) optimistic.current.delete(key)
    setItems((current) => current.map((notice) => (undone.has(notice.key) ? { ...notice, read: false } : notice)))
    setMarkFailed(true)
  }, [])

  const unread = items.filter((notice) => !notice.read)
  return { status, items, unread, markFailed, refresh, retry, markRead }
}
