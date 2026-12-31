import { useEffect, useMemo, useRef, useState } from 'react'
import { IconButton } from './IconButton'
import { ProgressBar } from './ProgressBar'
import { ProductSearchBox } from './ProductSearchBox'
import { Button, EmptyState, LoadError, Message, Panel, type MessageTone } from './Visual'
import { SHOPPING_TIMEOUT_MS, addShoppingListItem, dismissSuggestion, fetchSuggestions, finishShopping, listShoppingList, removeShoppingListItem, updateShoppingListItemFixed, type ShoppingListResult } from '../services/shoppingList'
import { readOffline, saveList, saveQueue, type QueueEntry } from '../services/offlineStore'
import type { MutationResult } from '../services/mutation'
import { enqueue, flush, overlay, prune, sameEntry, type FlushFailure } from '../services/shoppingQueue'
import { categoryLabel, type Product } from '../types/product'
import { navigateHash } from '../shoppingRoute'
import { settingsHash } from '../services/settingsRoute'
import type { SearchOption } from '../utils/productSearch'
import { initialCategory } from '../utils/quickProduct'
import { quickCreateProduct, suggestProductCategory } from '../services/product'
import type { ShoppingListItem, ShoppingListStatus, ShoppingSuggestion } from '../types/shoppingList'
import { mergeItems } from '../utils/mergeItems'
import { LIVE_LIST_TIMEOUT_MS, useLiveList } from './useLiveList'
import { useI18n } from '../i18n/I18nContext'
import { useLanguageChange } from '../i18n/useLanguageChange'
import { translate } from '../i18n/translate'

type Notice = { text: string; tone: MessageTone }
type ShoppingListProps = { products: Product[]; familyId: string; onProductsChange: (products: Product[]) => void }
/** Arrasto mínimo, só na horizontal, para abrir o menu do item (como na agenda da 057). */
const SWIPE_PX = 56

/** Guardado da mesma família neste celular (Feature 077): a lista abre dele, sem esperar o servidor. */
function storedFor(familyId: string) {
  const stored = readOffline()
  return stored && stored.familyId === familyId ? stored : null
}

export function ShoppingList({ products, familyId, onProductsChange }: ShoppingListProps) {
  const { t } = useI18n()
  const productsRef = useRef(products)
  productsRef.current = products
  const [stored] = useState(() => storedFor(familyId))
  /** Lista como o servidor a mostrou da última vez; o que a pessoa fez e ainda não foi enviado fica na fila, por cima (R8). */
  const [server, setServer] = useState<ShoppingListItem[]>(() => stored?.items ?? [])
  const [queue, setQueue] = useState<QueueEntry[]>(() => stored?.queue ?? [])
  /** Última chamada falhou por rede ou demora, ou o navegador avisou que está offline (R2). */
  const [unreachable, setUnreachable] = useState(false)
  const [browserOffline, setBrowserOffline] = useState(() => !navigator.onLine)
  const [sendFailed, setSendFailed] = useState(false)
  /** Feature 085: itens com remoção em andamento; ficam escondidos na hora e voltam se a remoção falhar. */
  const [removing, setRemoving] = useState<ReadonlySet<string>>(() => new Set())
  /** Feature 085: produtos removidos nesta compra; não reaparecem em "Sugeridos" até finalizar ou recarregar. */
  const [removedProducts, setRemovedProducts] = useState<ReadonlySet<string>>(() => new Set())
  const items = useMemo(() => overlay(server, queue, products).filter((item) => !removing.has(item.id)), [server, queue, products, removing])
  const removingCount = removing.size
  const offline = unreachable || browserOffline
  const [completedOpen, setCompletedOpen] = useState(false)
  const [notice, setNotice] = useState<Notice | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [loading, setLoading] = useState(() => stored?.items == null)
  const [busy, setBusy] = useState(false)
  /** Menu do item aberto (Features 021 e 058): um por vez. */
  const [openMenuId, setOpenMenuId] = useState<string | null>(null)
  /** Confirmação de "Finish shopping" aberta: o ciclo tira da lista tudo o que não é fixo. */
  const [confirmingFinish, setConfirmingFinish] = useState(false)
  /** Sugestões da despensa (Feature 027): a falha da carga só afeta a seção. */
  const [allSuggestions, setSuggestions] = useState<ShoppingSuggestion[]>([])
  const visibleSuggestions = useMemo(() => allSuggestions.filter((entry) => !removedProducts.has(entry.productId)), [allSuggestions, removedProducts])
  const [suggestionError, setSuggestionError] = useState<string | null>(null)
  /** Feature 079: sugestões recolhidas; definido uma vez, quando a lista termina de carregar (aberto só com a lista vazia). Não é guardado. */
  const [suggestionsOpen, setSuggestionsOpen] = useState<boolean | null>(() => stored?.items != null ? stored.items.length === 0 : null)
  /** Erro de sessão (401 ou 403): para a atualização periódica da Feature 076. */
  const [authFailed, setAuthFailed] = useState(false)
  const pending = useRef(false)
  const removingRef = useRef(new Set<string>())
  const mutations = useRef(0)
  const serverRef = useRef(server)
  const queueRef = useRef(queue)
  const cycleRef = useRef<string | null>(stored?.cycle ?? null)
  const incomingCycle = useRef<string | null>(null)
  const authFailedRef = useRef(false)
  const alive = useRef(true)
  const flushing = useRef<Promise<FlushFailure | null> | null>(null)
  const flushAgain = useRef(false)
  /** Entradas que o envio em andamento está mandando agora. */
  const inFlight = useRef<QueueEntry[]>([])
  /** Sobe a cada envio que resolveu entradas: uma leitura que começou antes dele está velha. */
  const settledVersion = useRef(0)
  /** Já houve uma lista (guardada ou lida): falha de uma ação não a troca por um erro. */
  const hasList = useRef(stored?.items != null)
  /** Finalizar em andamento: os toques ficam na fila e só saem depois da resposta, para não caírem na lista errada. */
  const finishing = useRef(false)
  useEffect(() => {
    alive.current = true
    return () => { alive.current = false }
  }, [])
  useEffect(() => { authFailedRef.current = authFailed })
  const swipe = useRef<{ x: number; y: number; swiped: boolean } | null>(null)
  const initialRequest = useRef<ReturnType<typeof listShoppingList> | null>(null)
  const initialSuggestions = useRef<ReturnType<typeof fetchSuggestions> | null>(null)

  useEffect(() => {
    let active = true
    if (!initialRequest.current) initialRequest.current = readList()
    void initialRequest.current.then((current) => {
      if (!active) return
      if (current.ok) {
        applyServer(current.items, current.cycle)
        setSuggestionsOpen((open) => open ?? current.items.length === 0)
      } else if (current.authExpired || stored?.items == null) {
        setSuggestionsOpen((open) => open ?? false)
        // Com a lista guardada na tela, falta de sinal ou demora não troca a lista por um erro.
        if (!current.unreachable || stored?.items == null) setLoadError(current.message)
        if (current.authExpired) setAuthFailed(true)
      }
      setLoading(false)
    })
    if (!initialSuggestions.current) initialSuggestions.current = fetchSuggestions()
    void initialSuggestions.current.then((current) => {
      if (!active) return
      if (current.ok) setSuggestions(current.suggestions)
      else setSuggestionError(current.message)
    })
    return () => { active = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Troca de idioma: avisos em estado voltam no idioma antigo; limpa e relê só o que falhou.
  useLanguageChange(() => {
    setNotice(null)
    if (loadError) {
      setLoadError(null)
      void listShoppingList().then((current) => {
        if (current.ok) applyServer(current.items, current.cycle)
        else setLoadError(current.message)
      })
    }
    if (suggestionError) {
      setSuggestionError(null)
      void refreshSuggestions()
    }
  })

  /** Uma ação sem resposta (rede ou demora) vale como "sem sinal" (R2), até a próxima chamada que der certo. */
  function noteSignal(result: MutationResult<unknown>) {
    if (result.outcome !== 'unknown') setUnreachable(false)
    else if (result.cause === 'network' || result.cause === 'timeout') setUnreachable(true)
  }

  async function recoverList() {
    let version: number
    let changes: number
    let current: ShoppingListResult
    do {
      // Um envio que resolveu entradas (ou uma remoção que terminou) durante a leitura a deixou velha: lê de novo, para não desfazer o toque.
      version = settledVersion.current
      changes = mutations.current
      current = await listShoppingList()
    } while (current.ok && (version !== settledVersion.current || changes !== mutations.current))
    if (current.ok) {
      applyServer(current.items, current.cycle)
      setLoadError(null)
      setUnreachable(false)
    } else if (hasList.current && !current.authExpired) {
      // A lista continua na tela e dá para marcar; a consulta periódica a atualiza quando o servidor voltar.
      if (current.unreachable) setUnreachable(true)
    } else {
      setLoadError(translate(current.authExpired ? 'app.state_unknown_sign_in' : 'app.state_unknown'))
    }
  }

  /** Guarda a lista do servidor (e o ciclo) na tela e no celular; entradas da fila que ficaram sem sentido saem. */
  function applyServer(next: ShoppingListItem[], cycle: string | null) {
    hasList.current = true
    cycleRef.current = cycle
    serverRef.current = next
    setServer(next)
    saveList(next, cycle)
    const pruned = prune(queueRef.current, next, cycle)
    if (pruned !== queueRef.current) setQueueNow(pruned)
  }

  /** Muda a lista do servidor com a resposta de uma ação que ainda precisa de sinal (fixar, remover, finalizar). */
  function patchServer(change: (current: ShoppingListItem[]) => ShoppingListItem[]) {
    // Leitura que começou antes desta resposta está velha.
    mutations.current += 1
    const next = change(serverRef.current)
    serverRef.current = next
    setServer(next)
    saveList(next, cycleRef.current)
  }

  function setQueueNow(next: QueueEntry[]) {
    queueRef.current = next
    saveQueue(next)
    if (alive.current) {
      setQueue(next)
      if (next.length === 0) setSendFailed(false)
    }
  }

  /** Envia a fila, uma execução por vez; um pedido durante o envio manda rodar de novo no fim. */
  function requestFlush(): Promise<FlushFailure | null> {
    if (authFailedRef.current) return Promise.resolve('auth')
    if (finishing.current) return Promise.resolve(null)
    if (flushing.current) {
      flushAgain.current = true
      return flushing.current
    }
    const run = (async () => {
      let failure: FlushFailure | null = null
      do {
        flushAgain.current = false
        const snapshot = queueRef.current
        if (snapshot.length === 0) break
        inFlight.current = snapshot
        const result = await flush(snapshot)
        inFlight.current = []
        failure = result.failure
        if (result.settled.length > 0 || result.applied.length > 0) {
          settledVersion.current += 1
          if (result.applied.length > 0) {
            const next = serverRef.current.slice()
            for (const applied of result.applied) {
              const index = next.findIndex((entry) => entry.id === applied.id)
              // Só o estado: fixar pode ter respondido antes e a resposta do envio traria o valor antigo.
              if (index >= 0) next[index] = { ...next[index], status: applied.status }
              else next.push(applied)
            }
            serverRef.current = next
            saveList(next, cycleRef.current)
            if (alive.current) setServer(next)
          }
          setQueueNow(queueRef.current.filter((entry) => !result.settled.some((done) => sameEntry(done, entry))))
        }
        // Mudança recusada com 4xx: a lista do servidor é outra (item removido, compra finalizada); a tela relê.
        if (result.discarded.length > 0) void converge()
        if (!alive.current) break
        if (failure === null) {
          setUnreachable(false)
          setSendFailed(false)
        } else {
          setSendFailed(true)
          setUnreachable(failure === 'offline')
          if (failure === 'auth') {
            authFailedRef.current = true
            setAuthFailed(true)
            setLoadError(translate('app.state_unknown_sign_in'))
          }
        }
      // Um pedido que chegou durante o envio (toque, sinal de volta) manda tentar de novo, mesmo depois de uma falha.
      } while (flushAgain.current && failure !== 'auth')
      return failure
    })().finally(() => { flushing.current = null })
    flushing.current = run
    return run
  }

  /** Relê a lista depois de descartes, sem passar por cima de um toque ou de um envio que aconteceu no meio. */
  async function converge() {
    const mutationsBefore = mutations.current
    const versionBefore = settledVersion.current
    const result = await listShoppingList()
    if (!alive.current || !result.ok) return
    if (mutations.current !== mutationsBefore || settledVersion.current !== versionBefore) return
    incomingCycle.current = result.cycle
    applyLiveItems(result.items)
  }

  /** Leitura da lista (inicial e periódica): envia a fila antes e descarta a resposta que um envio deixou velha. */
  /** "Tentar de novo" da lista sem lista guardada: repete só a leitura da lista. */
  async function retryList() {
    setLoadError(null)
    setLoading(true)
    const current = await readList()
    if (!alive.current) return
    if (current.ok) applyServer(current.items, current.cycle)
    else {
      setLoadError(current.message)
      if (current.authExpired) setAuthFailed(true)
    }
    setLoading(false)
  }

  async function readList(signal?: AbortSignal): Promise<ShoppingListResult> {
    const failure = await requestFlush()
    if (failure === 'auth') return { ok: false, message: translate('app.state_unknown_sign_in'), authExpired: true }
    if (failure === 'offline') return { ok: false, message: translate('shopping.svc_load_failed'), unreachable: true }
    const version = settledVersion.current
    const startedAt = Date.now()
    const result = await listShoppingList(signal)
    if (!alive.current) return result
    if (result.ok) setUnreachable(false)
    else if (result.unreachable && (!signal?.aborted || Date.now() - startedAt >= LIVE_LIST_TIMEOUT_MS - 200)) setUnreachable(true)
    else if (!result.unreachable && !result.authExpired) setUnreachable(false)
    if (settledVersion.current !== version) return { ok: false, message: '' }
    if (result.ok) incomingCycle.current = result.cycle
    return result
  }

  // Sinal de volta ou aba de volta: tenta enviar a fila; o navegador avisando offline vale como "sem sinal".
  useEffect(() => {
    function onOnline() {
      setBrowserOffline(false)
      // Sem nada na fila, uma leitura serve de prova de que o sinal voltou (R2: qualquer chamada bem-sucedida volta ao normal).
      void requestFlush().then(async () => {
        if (queueRef.current.length > 0 || authFailedRef.current) return
        const probe = await listShoppingList()
        if (alive.current && probe.ok) setUnreachable(false)
      })
    }
    function onOffline() { setBrowserOffline(true) }
    function onVisible() { if (document.visibilityState === 'visible') void requestFlush() }
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
      document.removeEventListener('visibilitychange', onVisible)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Com o sinal de volta, as sugestões que falharam sem sinal são lidas de novo.
  useEffect(() => {
    if (!offline && suggestionError) {
      setSuggestionError(null)
      void refreshSuggestions()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [offline])

  async function refreshSuggestions({ silent = false }: { silent?: boolean } = {}) {
    const current = await fetchSuggestions(SHOPPING_TIMEOUT_MS)
    if (current.ok) {
      setSuggestions(current.suggestions)
      setSuggestionError(null)
    } else if (!silent) {
      setSuggestionError(current.message)
    }
  }

  /** Feature 076: aplica a lista relida sem piscar; sugestões só são relidas se o conjunto mudou. */
  function applyLiveItems(incoming: ShoppingListItem[]) {
    hasList.current = true
    setLoadError(null)
    const cycle = incomingCycle.current
    const merged = mergeItems(serverRef.current, incoming)
    const changedCycle = cycle !== cycleRef.current
    cycleRef.current = cycle
    const pruned = prune(queueRef.current, incoming, cycle)
    if (pruned !== queueRef.current) setQueueNow(pruned)
    if (merged === serverRef.current) {
      if (changedCycle) saveList(merged, cycle)
      return
    }
    serverRef.current = merged
    setServer(merged)
    saveList(merged, cycle)
    if (merged.length === 0) setConfirmingFinish(false)
    void refreshSuggestions({ silent: true })
  }

  useLiveList({
    enabled: !loading && !authFailed,
    read: readList,
    mutationCount: () => mutations.current,
    busy: () => pending.current || removingRef.current.size > 0,
    onItems: applyLiveItems,
    onAuthExpired: () => {
      setAuthFailed(true)
      setLoadError(translate('app.state_unknown_sign_in'))
    },
  })

  async function keepSuggestion(suggestion: ShoppingSuggestion) {
    await runMutation(async () => {
      const result = await addShoppingListItem(suggestion.productId, SHOPPING_TIMEOUT_MS)
      noteSignal(result)
      setNotice({ text: result.message, tone: result.outcome === 'success' ? 'success' : 'error' })
      if (result.outcome !== 'rejected') {
        await Promise.all([recoverList(), refreshSuggestions()])
      }
    })
  }

  async function keepAllSuggestions() {
    await runMutation(async () => {
      let failure: string | null = null
      for (const suggestion of visibleSuggestions) {
        const result = await addShoppingListItem(suggestion.productId, SHOPPING_TIMEOUT_MS)
        noteSignal(result)
        if (result.outcome !== 'success' && failure === null) failure = result.message
        // Sem resposta, as próximas também esperariam o limite inteiro.
        if (result.outcome === 'unknown' && (result.cause === 'network' || result.cause === 'timeout')) break
      }
      if (failure !== null) setNotice({ text: failure, tone: 'error' })
      await Promise.all([recoverList(), refreshSuggestions()])
    })
  }

  async function removeSuggestion(suggestion: ShoppingSuggestion) {
    await runMutation(async () => {
      const result = await dismissSuggestion(suggestion.productId)
      noteSignal(result)
      setNotice({ text: result.message, tone: result.outcome === 'success' ? 'success' : 'error' })
      if (result.outcome === 'success') {
        setSuggestions((current) => current.filter((entry) => entry.productId !== suggestion.productId))
      } else if (result.outcome === 'unknown') {
        await refreshSuggestions()
      }
    })
  }

  const searchOptions = useMemo<SearchOption[]>(() => products.map((product) => {
    const listed = items.find((item) => item.productId === product.id)
    return {
      value: product.id, name: product.name, category: categoryLabel(product.category), unit: product.unit,
      tag: listed ? (listed.status === 'completed' ? 'in_list_done' : 'in_list') : undefined,
    }
  }), [products, items])

  async function runMutation(action: () => Promise<void>) {
    if (pending.current) return
    pending.current = true
    mutations.current += 1
    setBusy(true)
    setNotice(null)
    try {
      await action()
    } finally {
      mutations.current += 1
      pending.current = false
      setBusy(false)
    }
  }

  /**
   * Feature 077 (R3): marcar, desmarcar e adicionar valem na hora, com ou sem sinal. A mudança entra na fila guardada
   * e o envio roda em segundo plano, sem travar nenhum botão.
   */
  function applyChange(productId: string, status: ShoppingListStatus, message: string, add = false) {
    mutations.current += 1
    setQueueNow(enqueue(queueRef.current, { productId, status, add }, serverRef.current, cycleRef.current, inFlight.current))
    setNotice({ text: message, tone: 'success' })
    void requestFlush()
  }

  /** Feature 075: escolher um resultado adiciona; já na lista não duplica e comprado volta para "Falta comprar". */
  async function pickProduct(option: SearchOption): Promise<boolean> {
    if (option.tag === 'in_list' && !finishing.current) return true
    applyChange(option.value, 'necessary', translate(option.tag === 'in_list_done' ? 'shopping.svc_status' : 'shopping.svc_added'), finishing.current)
    return true
  }

  /** Feature 088: a IA sugere a categoria depois de o item entrar na lista; a falha é ignorada e nada espera por ela. */
  async function refineCategory(id: string) {
    const result = await suggestProductCategory(id)
    if (result.outcome !== 'success') return
    const refined = result.value
    const current = productsRef.current
    if (!current.some((entry) => entry.id === id && entry.category !== refined.category)) return
    onProductsChange(current.map((entry) => entry.id === id ? refined : entry))
  }

  /** Feature 088: cria o produto pelo nome e põe na lista; devolve `true` ou o texto do erro. */
  async function createAndAdd(name: string): Promise<true | string> {
    const result = await quickCreateProduct(name, initialCategory(name))
    noteSignal(result)
    if (result.outcome !== 'success') return result.outcome === 'rejected' ? result.message : translate('product_search.quick_failed')
    const product = result.value
    const next = [...productsRef.current.filter((entry) => entry.id !== product.id), product]
    productsRef.current = next
    onProductsChange(next)
    const listed = items.find((item) => item.productId === product.id)
    if (!(listed && listed.status !== 'completed' && !finishing.current)) {
      applyChange(product.id, 'necessary', translate(listed ? 'shopping.svc_status' : 'shopping.svc_added'), finishing.current)
    }
    if (result.status === 201 && product.category === 'other') void refineCategory(product.id)
    return true
  }

  function changeStatus(item: ShoppingListItem, status: ShoppingListStatus) {
    applyChange(item.productId, status, translate('shopping.svc_status'))
  }

  async function changeFixed(item: ShoppingListItem) {
    await runMutation(async () => {
      const result = await updateShoppingListItemFixed(item.id, !item.fixed)
      noteSignal(result)
      setNotice({ text: result.message, tone: result.outcome === 'success' ? 'success' : 'error' })
      if (result.outcome === 'rejected' && result.status === 409) {
        // O item já não existe: sai da lista sem erro.
        setNotice(null)
        patchServer((current) => current.filter((entry) => entry.id !== item.id))
      } else if (result.outcome === 'success') {
        patchServer((current) => current.map((entry) => entry.id === item.id ? { ...entry, fixed: result.value.fixed } : entry))
      } else if (result.outcome === 'unknown') {
        await recoverList()
      }
    })
  }

  /** Feature 085: a remoção é um pedido independente, sem a trava de `runMutation`; o item some na hora. */
  async function removeItem(item: ShoppingListItem) {
    if (removingRef.current.has(item.id)) return
    setNotice(null)
    removingRef.current.add(item.id)
    setRemoving(new Set(removingRef.current))
    mutations.current += 1
    const stopHiding = () => {
      mutations.current += 1
      removingRef.current.delete(item.id)
      if (alive.current) setRemoving(new Set(removingRef.current))
    }
    const result = await removeShoppingListItem(item.id)
    if (alive.current) noteSignal(result)
    if (result.outcome === 'success' || (result.outcome === 'rejected' && result.status === 409)) {
      patchServer((current) => current.filter((entry) => entry.id !== item.id))
      stopHiding()
      if (!alive.current) return
      if (result.outcome === 'success') setNotice({ text: result.message, tone: 'success' })
      setRemovedProducts((current) => new Set(current).add(item.productId))
      void refreshSuggestions({ silent: true })
      return
    }
    stopHiding()
    if (!alive.current) return
    if (result.outcome === 'unknown' && result.authExpired) {
      setNotice({ text: result.message, tone: 'error' })
      return
    }
    await recoverList()
    if (alive.current && serverRef.current.some((entry) => entry.id === item.id)) {
      setNotice({ text: translate('shopping.remove_failed', { name: item.name }), tone: 'error' })
    }
  }

  async function finish() {
    setConfirmingFinish(false)
    if (removingRef.current.size > 0) return
    await runMutation(async () => {
      // As mudanças guardadas vão antes; sem sinal a compra não é finalizada.
      await requestFlush()
      if (queueRef.current.length > 0) {
        setNotice({ text: translate('shopping.finish_needs_signal'), tone: 'error' })
        return
      }
      finishing.current = true
      let listMayHaveChanged: boolean
      try {
        const result = await finishShopping()
        noteSignal(result)
        setNotice({ text: result.message, tone: result.outcome === 'success' ? 'success' : 'error' })
        listMayHaveChanged = result.outcome !== 'rejected'
        if (result.outcome === 'success') {
          // Marcação feita durante o finalizar era da lista que acabou; produto adicionado entra na lista nova.
          setQueueNow(queueRef.current.filter((entry) => entry.add))
          setRemovedProducts(new Set())
          // A compra finalizada muda a geração da lista; até a próxima leitura trazer o ciclo novo, as mudanças vão sem ele.
          cycleRef.current = null
          patchServer(() => result.value)
        } else if (result.outcome === 'unknown') {
          // Pode ter finalizado: se o ciclo mudou, a leitura tira da fila as marcações da lista antiga.
          await recoverList()
        }
      } finally {
        finishing.current = false
      }
      if (queueRef.current.length > 0) void requestFlush()
      if (listMayHaveChanged) await refreshSuggestions()
    })
    document.getElementById('finish-shopping')?.focus()
  }

  function closeMenu(item: ShoppingListItem) {
    setOpenMenuId(null)
    document.getElementById(`item-name-${item.id}`)?.focus()
  }

  // Deslizar só com toque abre o menu; mouse e teclado usam o nome.
  function onPointerDown(pointer: React.PointerEvent) {
    swipe.current = pointer.pointerType === 'touch' ? { x: pointer.clientX, y: pointer.clientY, swiped: false } : null
  }

  function onPointerUp(pointer: React.PointerEvent, item: ShoppingListItem) {
    const start = swipe.current
    if (!start || pointer.pointerType !== 'touch') return
    const distance = Math.abs(pointer.clientX - start.x)
    if (distance >= SWIPE_PX && distance > Math.abs(pointer.clientY - start.y)) {
      start.swiped = true
      setOpenMenuId(item.id)
    }
  }

  /** O clique que vem logo depois do gesto é do próprio gesto: não abre, fecha nem marca. */
  function followsSwipe() {
    const swiped = swipe.current?.swiped ?? false
    swipe.current = null
    return swiped
  }

  /** Botões que precisam de sinal (R1): desligados sem sinal, com a linha de aviso como motivo. */
  const blocked = busy || offline
  const offlineReason = offline ? 'shopping-offline-notice' : undefined
  /** Feature 085 (R7): com remoção em andamento, "Fixo" e "Finalizar compra" esperam; a faixa diz o motivo. */
  const removalReason = offline || removingCount > 0 ? 'shopping-offline-notice' : undefined

  function renderNotice() {
    const count = queue.length
    let text: string | null = null
    if (offline) text = count === 0 ? t('shopping.offline_none') : count === 1 ? t('shopping.offline_one') : t('shopping.offline_many', { count })
    else if (removingCount > 0) text = t('shopping.removing_wait')
    else if (sendFailed && count > 0) text = count === 1 ? t('shopping.pending_one') : t('shopping.pending_many', { count })
    return (
      <div id="shopping-offline-notice" aria-live="polite">
        {text && <Message tone="warning">{text}</Message>}
      </div>
    )
  }

  function renderSuggestions() {
    if (suggestionError && offline) return null
    if (suggestionError) return <Message tone="error">{suggestionError}</Message>
    const suggestions = visibleSuggestions
    if (suggestions.length === 0) return null
    const open = suggestionsOpen === true
    return (
      <section aria-label={t('shopping.suggested_label')} className="suggestions">
        <h3>
          <Button type="button" variant="secondary" className="suggestions-toggle" aria-expanded={open}
            aria-controls="suggestions-list" onClick={() => setSuggestionsOpen(!open)}>
            <span>{t('shopping.suggested_count', { count: suggestions.length })}</span>
            <span className="suggestions-arrow" aria-hidden="true">▾</span>
          </Button>
        </h3>
        <div id="suggestions-list" className="suggestions-body" hidden={!open}>
          <p className="subtitle">{t('shopping.suggested_hint')}</p>
          {suggestions.length >= 2 && (
            <Button type="button" variant="secondary" disabled={blocked} aria-describedby={offlineReason} aria-label={t('shopping.suggestion_add_all_aria')}
              onClick={() => void keepAllSuggestions()}>{t('shopping.suggestion_add_all')}</Button>
          )}
          <ul className="shopping-rows">
            {suggestions.map((suggestion) => (
              <li key={suggestion.productId} className="shopping-row shopping-row--suggestion">
                <span className="shopping-row-text">{suggestion.name}</span>
                <Button type="button" variant="secondary" disabled={blocked} aria-describedby={offlineReason}
                  aria-label={t('shopping.suggestion_add_aria', { name: suggestion.name })}
                  onClick={() => void keepSuggestion(suggestion)}>{t('shopping.suggestion_add')}</Button>
                <Button type="button" variant="secondary" disabled={blocked} aria-describedby={offlineReason}
                  aria-label={t('shopping.suggestion_dismiss_aria', { name: suggestion.name })}
                  onClick={() => void removeSuggestion(suggestion)}>{t('shopping.suggestion_dismiss')}</Button>
              </li>
            ))}
          </ul>
        </div>
      </section>
    )
  }

  function renderProgress() {
    const done = items.filter((item) => item.status === 'completed').length
    return (
      <>
        <ProgressBar value={done} total={items.length} label={t('shopping.progress', { done, total: items.length })} />
        {done === items.length && <p className="all-done" role="status">{t('shopping.all_ready')} <span aria-hidden="true">🎉</span></p>}
      </>
    )
  }

  function renderItems(status: ShoppingListStatus, title: string) {
    const matchingItems = items.filter((item) => item.status === status)
    const collapsible = status === 'completed' && matchingItems.length > 0
    return (
      <section aria-label={t('shopping.items_section', { title })}>
        {collapsible ? (
          <h3>
            <Button type="button" variant="secondary" className="completed-toggle" aria-expanded={completedOpen}
              aria-controls="completed-items" onClick={() => setCompletedOpen((open) => !open)}>
              {title} ({matchingItems.length})
            </Button>
          </h3>
        ) : <h3>{title}</h3>}
        {matchingItems.length === 0 ? <EmptyState>{t(status === 'necessary' ? 'shopping.empty_needed' : 'shopping.empty_completed')}</EmptyState> : collapsible && !completedOpen ? null : (
          <ul className="shopping-rows" id={collapsible ? 'completed-items' : undefined}>
            {matchingItems.map(renderItem)}
          </ul>
        )}
      </section>
    )
  }

  function renderItem(item: ShoppingListItem) {
    const completed = item.status === 'completed'
    const open = openMenuId === item.id
    /** Item que só existe no celular até o envio: ainda não dá para fixar nem remover. */
    const local = queue.some((entry) => entry.add && entry.localId === item.id)
    return (
      <li key={item.id} className={`shopping-row${completed ? ' shopping-row--completed' : ''}`}
        onKeyDown={(event) => { swipe.current = null; if (event.key === 'Escape' && open) closeMenu(item) }}>
        <div className="shopping-row-main" onPointerDown={onPointerDown} onPointerUp={(event) => onPointerUp(event, item)}>
          <button type="button" className="shopping-row-name" id={`item-name-${item.id}`} aria-expanded={open}
            aria-controls={`item-menu-${item.id}`}
            onClick={() => { if (!followsSwipe()) setOpenMenuId(open ? null : item.id) }}>{item.name}</button>
          <label className="shopping-row-check">
            <input type="checkbox" checked={completed}
              aria-label={t(completed ? 'shopping.mark_necessary_aria' : 'shopping.complete_aria', { name: item.name })}
              onChange={() => {
                if (followsSwipe()) return
                setOpenMenuId(null)
                void changeStatus(item, completed ? 'necessary' : 'completed')
              }} />
          </label>
          <IconButton icon="more" label={t('shopping.row_actions', { name: item.name })} aria-expanded={open}
            aria-controls={`item-menu-${item.id}`}
            onClick={() => { if (!followsSwipe()) setOpenMenuId(open ? null : item.id) }} />
        </div>
        <div id={`item-menu-${item.id}`} className="shopping-row-menu" hidden={!open}>
          <Button type="button" variant="secondary" disabled={blocked || local || removingCount > 0} aria-describedby={removalReason} aria-pressed={item.fixed}
            aria-label={t(item.fixed ? 'shopping.unfix_aria' : 'shopping.fix_aria', { name: item.name })}
            onClick={() => { closeMenu(item); void changeFixed(item) }}>
            {t(item.fixed ? 'shopping.unfix' : 'shopping.fix')}
          </Button>
          <Button type="button" variant="danger" disabled={offline || local} aria-describedby={offlineReason}
            aria-label={t('shopping.remove_item_aria', { name: item.name })}
            onClick={() => { setOpenMenuId(null); void removeItem(item) }}>{t('shopping.remove')}</Button>
        </div>
      </li>
    )
  }

  const searchArea = useRef<HTMLDivElement>(null)
  /** Feature 083: o botão da lista vazia foca a busca; sem produtos cadastrados, leva ao cadastro. */
  function addProduct() {
    if (products.length === 0) { navigateHash(settingsHash('products')); return }
    searchArea.current?.querySelector('input')?.focus()
  }

  return (
    <Panel id="shopping-list">
      <div className="panel-heading">
        <h2>{t('shopping.title')}</h2>
      </div>
      {renderNotice()}
      <div className="form" ref={searchArea}>
        <ProductSearchBox label={t('shopping.product')} value="" options={searchOptions} clearOnSelect
          disabled={loading} onSelect={pickProduct}
          createOption={{ onCreate: createAndAdd, disabled: offline, describedBy: offlineReason }} />
      </div>
      {loading ? <Message>{t('shopping.loading')}</Message> : (
        <>
          {renderSuggestions()}
          {loadError && <LoadError message={loadError} canRetry={!authFailed} onRetry={() => void retryList()} />}
          {!loadError && items.length > 0 && renderProgress()}
          {!loadError && items.length === 0 ? <EmptyState action={<Button type="button" onClick={addProduct}>{t('empty.add_product')}</Button>}>{t('shopping.empty')}</EmptyState> : (
            !loadError && <>{renderItems('necessary', t('shopping.needed'))}{renderItems('completed', t('shopping.completed'))}</>
          )}
          {!loadError && items.length > 0 && (confirmingFinish ? (
            <div className="delete-confirmation finish-shopping">
              <span>{t('shopping.finish_question')}</span>
              <div className="item-actions">
                <Button type="button" variant="danger" disabled={blocked || removingCount > 0} aria-describedby={removalReason} onClick={() => void finish()}>{t('shopping.finish')}</Button>
                <Button type="button" variant="secondary" disabled={busy}
                  onClick={() => { setConfirmingFinish(false); document.getElementById('finish-shopping')?.focus() }}>
                  {t('shopping.keep_shopping')}
                </Button>
              </div>
            </div>
          ) : (
            <div className="item-actions finish-shopping">
              <Button type="button" id="finish-shopping" disabled={blocked || removingCount > 0} aria-describedby={removalReason}
                onClick={() => { setConfirmingFinish(true); setNotice(null) }}>{t('shopping.finish_shopping')}</Button>
            </div>
          ))}
        </>
      )}
      {notice && <Message tone={notice.tone}>{notice.text}</Message>}
    </Panel>
  )
}
