import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useI18n } from '../i18n/I18nContext'
import { markReadInBatches } from '../services/notificationReads'
import { buildNotifications, loadNotificationData, type NotificationData } from '../services/notifications'

/** Intervalo da releitura periódica dos avisos (5 minutos). */
export const NOTIFICATION_REFRESH_MS = 300000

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
  const serverReads = useRef(new Set<string>())
  const pending = useRef(new Set<string>())
  /** Gravação em curso de cada chave: um segundo toque espera por ela em vez de dar o aviso como gravado. */
  const saving = useRef(new Map<string, Promise<boolean>>())

  const refresh = useCallback(async ({ silent = false }: { silent?: boolean } = {}) => {
    const request = ++latest.current
    const result = await loadNotificationData(hasFamily)
    if (request !== latest.current) return
    if (result.ok) {
      serverReads.current = new Set(result.data.readKeys)
      setData(result.data)
      setLocalReads(new Set(pending.current))
      setStatus('ready')
    } else if (!silent) {
      setStatus('error')
    }
    // Releitura periódica que falha mantém os avisos e o estado anteriores.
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
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') void refresh({ silent: true })
    }, NOTIFICATION_REFRESH_MS)
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      clearInterval(timer)
    }
  }, [refresh])

  const items = useMemo(() => {
    if (!data) return []
    return buildNotifications(data.sources, new Set([...data.readKeys, ...localReads]), data.now)
    // O idioma entra para remontar os textos; nenhuma leitura é refeita.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, localReads, language])

  /** Devolve `true` se todos os lotes gravaram (Feature 060). */
  const markRead = useCallback((keys: string[]): Promise<boolean> => {
    setMarkFailed(false)
    // Só grava o que ainda não está lido: um grupo parcialmente lido não regrava as chaves antigas.
    keys = keys.filter((key) => !pending.current.has(key) && !serverReads.current.has(key))
    if (keys.length === 0) return Promise.resolve(true)
    for (const key of keys) pending.current.add(key)
    setLocalReads(new Set(pending.current))
    const result = markReadInBatches(keys).then((failed) => {
      for (const key of keys) saving.current.delete(key)
      if (failed.length === 0) return true
      for (const key of failed) pending.current.delete(key)
      setLocalReads(new Set(pending.current))
      setMarkFailed(true)
      return false
    })
    for (const key of keys) saving.current.set(key, result)
    return result
  }, [])

  /** Toque num aviso (todas as chaves do grupo): grava as não lidas; o que ainda está gravando é esperado. */
  const markTapped = useCallback(async (keys: string[], read: boolean): Promise<boolean> => {
    const running = [...new Set(keys.flatMap((key) => saving.current.get(key) ?? []))]
    if (running.length === 0) return markRead(read ? [] : keys)
    setMarkFailed(false)
    const done = await Promise.all(running)
    if (!done.every(Boolean)) return false
    return markRead(read ? [] : keys)
  }, [markRead])

  const unread = items.filter((notice) => !notice.read)
  return { status, items, unread, markFailed, refresh, retry, markRead, markTapped }
}
