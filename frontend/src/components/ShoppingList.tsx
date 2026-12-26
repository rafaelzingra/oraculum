import { useEffect, useMemo, useRef, useState } from 'react'
import { IconButton } from './IconButton'
import { ProgressBar } from './ProgressBar'
import { ProductSearchBox } from './ProductSearchBox'
import { Button, EmptyState, Message, Panel, type MessageTone } from './Visual'
import { addShoppingListItem, dismissSuggestion, fetchSuggestions, finishShopping, listShoppingList, removeShoppingListItem, updateShoppingListItemFixed, updateShoppingListItemStatus } from '../services/shoppingList'
import { categoryLabel, type Product } from '../types/product'
import { settingsHash } from '../services/settingsRoute'
import type { SearchOption } from '../utils/productSearch'
import type { ShoppingListItem, ShoppingListStatus, ShoppingSuggestion } from '../types/shoppingList'
import { mergeItems } from '../utils/mergeItems'
import { useLiveList } from './useLiveList'
import { useI18n } from '../i18n/I18nContext'
import { useLanguageChange } from '../i18n/useLanguageChange'
import { translate } from '../i18n/translate'

type Notice = { text: string; tone: MessageTone }
type ShoppingListProps = { products: Product[] }
/** Arrasto mínimo, só na horizontal, para abrir o menu do item (como na agenda da 057). */
const SWIPE_PX = 56

export function ShoppingList({ products }: ShoppingListProps) {
  const { t } = useI18n()
  const [items, setItems] = useState<ShoppingListItem[]>([])
  const [completedOpen, setCompletedOpen] = useState(false)
  const [notice, setNotice] = useState<Notice | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  /** Menu do item aberto (Features 021 e 058): um por vez. */
  const [openMenuId, setOpenMenuId] = useState<string | null>(null)
  /** Confirmação de "Finish shopping" aberta: o ciclo tira da lista tudo o que não é fixo. */
  const [confirmingFinish, setConfirmingFinish] = useState(false)
  /** Sugestões da despensa (Feature 027): a falha da carga só afeta a seção. */
  const [suggestions, setSuggestions] = useState<ShoppingSuggestion[]>([])
  const [suggestionError, setSuggestionError] = useState<string | null>(null)
  /** Erro de sessão (401 ou 403): para a atualização periódica da Feature 076. */
  const [authFailed, setAuthFailed] = useState(false)
  const pending = useRef(false)
  const mutations = useRef(0)
  const itemsRef = useRef<ShoppingListItem[]>([])
  useEffect(() => { itemsRef.current = items })
  const swipe = useRef<{ x: number; y: number; swiped: boolean } | null>(null)
  const initialRequest = useRef<ReturnType<typeof listShoppingList> | null>(null)
  const initialSuggestions = useRef<ReturnType<typeof fetchSuggestions> | null>(null)

  useEffect(() => {
    let active = true
    if (!initialRequest.current) initialRequest.current = listShoppingList()
    void initialRequest.current.then((current) => {
      if (!active) return
      if (current.ok) setItems(current.items)
      else {
        setLoadError(current.message)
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
  }, [])

  // Troca de idioma: avisos em estado voltam no idioma antigo; limpa e relê só o que falhou.
  useLanguageChange(() => {
    setNotice(null)
    if (loadError) {
      setLoadError(null)
      void listShoppingList().then((current) => {
        if (current.ok) setItems(current.items)
        else setLoadError(current.message)
      })
    }
    if (suggestionError) {
      setSuggestionError(null)
      void refreshSuggestions()
    }
  })

  async function recoverList() {
    const current = await listShoppingList()
    if (current.ok) {
      setItems(current.items)
      setLoadError(null)
    } else {
      setLoadError(translate(current.authExpired ? 'app.state_unknown_sign_in' : 'app.state_unknown'))
    }
  }

  async function refreshSuggestions({ silent = false }: { silent?: boolean } = {}) {
    const current = await fetchSuggestions()
    if (current.ok) {
      setSuggestions(current.suggestions)
      setSuggestionError(null)
    } else if (!silent) {
      setSuggestionError(current.message)
    }
  }

  /** Feature 076: aplica a lista relida sem piscar; sugestões só são relidas se o conjunto mudou. */
  function applyLiveItems(incoming: ShoppingListItem[]) {
    setLoadError(null)
    const merged = mergeItems(itemsRef.current, incoming)
    if (merged === itemsRef.current) return
    itemsRef.current = merged
    setItems(merged)
    if (merged.length === 0) setConfirmingFinish(false)
    void refreshSuggestions({ silent: true })
  }

  useLiveList({
    enabled: !loading && !authFailed,
    read: listShoppingList,
    mutationCount: () => mutations.current,
    busy: () => pending.current,
    onItems: applyLiveItems,
    onAuthExpired: () => {
      setAuthFailed(true)
      setLoadError(translate('app.state_unknown_sign_in'))
    },
  })

  async function keepSuggestion(suggestion: ShoppingSuggestion) {
    await runMutation(async () => {
      const result = await addShoppingListItem(suggestion.productId)
      setNotice({ text: result.message, tone: result.outcome === 'success' ? 'success' : 'error' })
      if (result.outcome !== 'rejected') {
        await Promise.all([recoverList(), refreshSuggestions()])
      }
    })
  }

  async function keepAllSuggestions() {
    await runMutation(async () => {
      let failure: string | null = null
      for (const suggestion of suggestions) {
        const result = await addShoppingListItem(suggestion.productId)
        if (result.outcome !== 'success' && failure === null) failure = result.message
      }
      if (failure !== null) setNotice({ text: failure, tone: 'error' })
      await Promise.all([recoverList(), refreshSuggestions()])
    })
  }

  async function removeSuggestion(suggestion: ShoppingSuggestion) {
    await runMutation(async () => {
      const result = await dismissSuggestion(suggestion.productId)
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

  async function addItem(productId: string): Promise<boolean> {
    let added = false
    await runMutation(async () => {
      const result = await addShoppingListItem(productId)
      setNotice({ text: result.message, tone: result.outcome === 'success' ? 'success' : 'error' })
      if (result.outcome === 'success') {
        added = true
        setItems((current) => current.some((item) => item.id === result.value.id)
          ? current.map((item) => item.id === result.value.id ? result.value : item)
          : [...current, result.value])
        await refreshSuggestions()
      } else if (result.outcome === 'unknown') {
        await Promise.all([recoverList(), refreshSuggestions()])
      }
    })
    return added
  }

  /** Feature 075: escolher um resultado adiciona; já na lista não duplica e comprado volta para "Falta comprar". */
  async function pickProduct(option: SearchOption): Promise<boolean> {
    if (option.tag === 'in_list') return true
    if (option.tag === 'in_list_done') {
      const item = items.find((entry) => entry.productId === option.value)
      if (!item) return true
      let restored = false
      await runMutation(async () => {
        const result = await updateShoppingListItemStatus(item.id, 'necessary')
        setNotice({ text: result.message, tone: result.outcome === 'success' ? 'success' : 'error' })
        if (result.outcome === 'success') {
          restored = true
          setItems((current) => current.map((entry) => entry.id === item.id ? result.value : entry))
        } else if (result.outcome === 'unknown') {
          await recoverList()
        }
      })
      return restored
    }
    return addItem(option.value)
  }

  async function changeStatus(item: ShoppingListItem, status: ShoppingListStatus) {
    await runMutation(async () => {
      const result = await updateShoppingListItemStatus(item.id, status)
      setNotice({ text: result.message, tone: result.outcome === 'success' ? 'success' : 'error' })
      if (result.outcome === 'success') {
        setItems((current) => current.map((entry) => entry.id === item.id ? result.value : entry))
      } else if (result.outcome === 'unknown') {
        await recoverList()
      }
    })
  }

  async function changeFixed(item: ShoppingListItem) {
    await runMutation(async () => {
      const result = await updateShoppingListItemFixed(item.id, !item.fixed)
      setNotice({ text: result.message, tone: result.outcome === 'success' ? 'success' : 'error' })
      if (result.outcome === 'success') {
        setItems((current) => current.map((entry) => entry.id === item.id ? result.value : entry))
      } else if (result.outcome === 'unknown') {
        await recoverList()
      }
    })
  }

  async function removeItem(item: ShoppingListItem) {
    await runMutation(async () => {
      const result = await removeShoppingListItem(item.id)
      setNotice({ text: result.message, tone: result.outcome === 'success' ? 'success' : 'error' })
      if (result.outcome === 'success') {
        setItems((current) => current.filter((entry) => entry.id !== item.id))
        await refreshSuggestions()
      } else if (result.outcome === 'unknown') {
        await Promise.all([recoverList(), refreshSuggestions()])
      }
    })
  }

  async function finish() {
    setConfirmingFinish(false)
    await runMutation(async () => {
      const result = await finishShopping()
      setNotice({ text: result.message, tone: result.outcome === 'success' ? 'success' : 'error' })
      if (result.outcome === 'success') {
        setItems(result.value)
        await refreshSuggestions()
      } else if (result.outcome === 'unknown') {
        await Promise.all([recoverList(), refreshSuggestions()])
      }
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

  function renderSuggestions() {
    if (suggestionError) return <Message tone="error">{suggestionError}</Message>
    if (suggestions.length === 0) return null
    return (
      <section aria-label={t('shopping.suggested_label')} className="suggestions">
        <div className="suggestions-header">
          <h3>{t('shopping.suggested')}</h3>
          {suggestions.length >= 2 && (
            <Button type="button" variant="secondary" disabled={busy} aria-label={t('shopping.keep_all_aria')}
              onClick={() => void keepAllSuggestions()}>{t('shopping.keep_all')}</Button>
          )}
        </div>
        <p className="subtitle">{t('shopping.suggested_hint')}</p>
        <ul className="shopping-rows">
          {suggestions.map((suggestion) => (
            <li key={suggestion.productId} className="shopping-row shopping-row--suggestion">
              <span className="shopping-row-text">{suggestion.name}</span>
              <Button type="button" variant="secondary" disabled={busy} aria-label={t('shopping.keep_aria', { name: suggestion.name })}
                onClick={() => void keepSuggestion(suggestion)}>{t('shopping.keep')}</Button>
              <Button type="button" variant="secondary" disabled={busy}
                aria-label={t('shopping.remove_suggestion_aria', { name: suggestion.name })}
                onClick={() => void removeSuggestion(suggestion)}>{t('shopping.remove')}</Button>
            </li>
          ))}
        </ul>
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
    return (
      <li key={item.id} className={`shopping-row${completed ? ' shopping-row--completed' : ''}`}
        onKeyDown={(event) => { swipe.current = null; if (event.key === 'Escape' && open) closeMenu(item) }}>
        <div className="shopping-row-main" onPointerDown={onPointerDown} onPointerUp={(event) => onPointerUp(event, item)}>
          <button type="button" className="shopping-row-name" id={`item-name-${item.id}`} aria-expanded={open}
            aria-controls={`item-menu-${item.id}`}
            onClick={() => { if (!followsSwipe()) setOpenMenuId(open ? null : item.id) }}>{item.name}</button>
          <label className="shopping-row-check">
            <input type="checkbox" checked={completed} disabled={busy}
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
          <Button type="button" variant="secondary" disabled={busy} aria-pressed={item.fixed}
            aria-label={t(item.fixed ? 'shopping.unfix_aria' : 'shopping.fix_aria', { name: item.name })}
            onClick={() => { closeMenu(item); void changeFixed(item) }}>
            {t(item.fixed ? 'shopping.unfix' : 'shopping.fix')}
          </Button>
          <Button type="button" variant="danger" disabled={busy}
            aria-label={t('shopping.remove_item_aria', { name: item.name })}
            onClick={() => { setOpenMenuId(null); void removeItem(item) }}>{t('shopping.remove')}</Button>
        </div>
      </li>
    )
  }

  return (
    <Panel id="shopping-list">
      <div className="panel-heading">
        <h2>{t('shopping.title')}</h2>
      </div>
      <div className="form">
        <ProductSearchBox label={t('shopping.product')} value="" options={searchOptions} clearOnSelect
          disabled={loading || products.length === 0} onSelect={pickProduct}
          noResultAction={<a href={settingsHash('products')}>{t('product_search.register')}</a>} />
      </div>
      {loading ? <Message>{t('shopping.loading')}</Message> : (
        <>
          {renderSuggestions()}
          {loadError && <Message tone="error">{loadError}</Message>}
          {!loadError && items.length > 0 && renderProgress()}
          {!loadError && items.length === 0 ? <EmptyState>{t('shopping.empty')}</EmptyState> : (
            !loadError && <>{renderItems('necessary', t('shopping.needed'))}{renderItems('completed', t('shopping.completed'))}</>
          )}
          {!loadError && items.length > 0 && (confirmingFinish ? (
            <div className="delete-confirmation finish-shopping">
              <span>{t('shopping.finish_question')}</span>
              <div className="item-actions">
                <Button type="button" variant="danger" disabled={busy} onClick={() => void finish()}>{t('shopping.finish')}</Button>
                <Button type="button" variant="secondary" disabled={busy}
                  onClick={() => { setConfirmingFinish(false); document.getElementById('finish-shopping')?.focus() }}>
                  {t('shopping.keep_shopping')}
                </Button>
              </div>
            </div>
          ) : (
            <div className="item-actions finish-shopping">
              <Button type="button" id="finish-shopping" disabled={busy}
                onClick={() => { setConfirmingFinish(true); setNotice(null) }}>{t('shopping.finish_shopping')}</Button>
            </div>
          ))}
        </>
      )}
      {notice && <Message tone={notice.tone}>{notice.text}</Message>}
    </Panel>
  )
}
