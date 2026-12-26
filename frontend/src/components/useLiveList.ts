import { useEffect, useRef } from 'react'
import type { ShoppingListItem } from '../types/shoppingList'

/** Intervalo da consulta periódica da lista (Feature 076). */
export const LIVE_LIST_REFRESH_MS = 10000
/** Sem atividade da pessoa por este tempo, a consulta para até o próximo toque. */
export const LIVE_LIST_IDLE_MS = 600000
/** Consulta sem resposta por este tempo é abandonada, para não travar as próximas (sinal fraco no mercado). */
export const LIVE_LIST_TIMEOUT_MS = 8000

type LiveListResult = { ok: true; items: ShoppingListItem[] } | { ok: false; message: string; authExpired?: boolean }

type LiveListOptions = {
  /** Primeira carga concluída (com ou sem erro não-auth), sem erro de sessão. */
  enabled: boolean
  read: (signal: AbortSignal) => Promise<LiveListResult>
  mutationCount: () => number
  /** Mutação em andamento: lê o ref, nunca estado React. */
  busy: () => boolean
  onItems: (items: ShoppingListItem[]) => void
  onAuthExpired: () => void
}

/**
 * Feature 076: relê a lista a cada 10 s enquanto a aba está visível e a pessoa ativa. Uma consulta válida por vez:
 * a que passa de 8 s, ou que estava pendente quando a pessoa volta, é cancelada e sua resposta, descartada. Resposta
 * que chega depois de uma mutação (ou durante uma) é descartada; falha de rede, 5xx e formato inválido são silenciosos.
 */
export function useLiveList(options: LiveListOptions) {
  const latest = useRef(options)
  useEffect(() => { latest.current = options })
  const { enabled } = options

  useEffect(() => {
    if (!enabled) return
    let alive = true
    let pending: AbortController | undefined
    let lastActivity = Date.now()
    let timer: ReturnType<typeof setInterval> | undefined

    function active() {
      return document.visibilityState === 'visible' && Date.now() - lastActivity < LIVE_LIST_IDLE_MS
    }

    function abandon() {
      pending?.abort()
      pending = undefined
    }

    async function poll() {
      if (pending || !active()) return
      const request = new AbortController()
      pending = request
      const timeout = setTimeout(() => { if (pending === request) abandon() }, LIVE_LIST_TIMEOUT_MS)
      const { read, mutationCount } = latest.current
      const started = mutationCount()
      try {
        const result = await read(request.signal)
        if (!alive || pending !== request) return
        const current = latest.current
        if (current.mutationCount() !== started || current.busy()) return
        if (result.ok) current.onItems(result.items)
        else if (result.authExpired) {
          alive = false
          if (timer) clearInterval(timer)
          current.onAuthExpired()
        }
      } catch {
        // Falha silenciosa: a próxima rodada tenta de novo.
      } finally {
        clearTimeout(timeout)
        if (pending === request) pending = undefined
      }
    }

    function start() {
      if (timer) clearInterval(timer)
      timer = setInterval(() => void poll(), LIVE_LIST_REFRESH_MS)
    }

    /** Volta da pessoa: a consulta pendente pode ter ficado presa, então a troca por uma nova e reinicia o intervalo. */
    function resume() {
      abandon()
      start()
      void poll()
    }

    function onActivity() {
      const wasIdle = Date.now() - lastActivity >= LIVE_LIST_IDLE_MS
      lastActivity = Date.now()
      if (wasIdle) resume()
    }

    // Voltar à aba é atividade: mesmo depois de mais de 10 min oculta, consulta na hora e reinicia o intervalo.
    function onVisible() {
      if (document.visibilityState !== 'visible') return
      lastActivity = Date.now()
      resume()
    }

    start()
    document.addEventListener('visibilitychange', onVisible)
    const passive = { passive: true } as const
    window.addEventListener('pointerdown', onActivity, passive)
    window.addEventListener('keydown', onActivity, passive)
    window.addEventListener('touchstart', onActivity, passive)
    window.addEventListener('scroll', onActivity, { passive: true, capture: true })
    return () => {
      alive = false
      abandon()
      if (timer) clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('pointerdown', onActivity)
      window.removeEventListener('keydown', onActivity)
      window.removeEventListener('touchstart', onActivity)
      window.removeEventListener('scroll', onActivity, { capture: true })
    }
  }, [enabled])
}
