import { useEffect, useRef, useState } from 'react'
import { PhotoCredit, ProductThumb } from './ProductThumb'
import { usePhotoSync } from './usePhotoSync'
import { Button, EmptyState, List, ListItem, Message, Panel, type MessageTone } from './Visual'
import { addShoppingListItem, dismissSuggestion, fetchSuggestions, finishShopping, listShoppingList, removeShoppingListItem, updateShoppingListItemFixed, updateShoppingListItemStatus } from '../services/shoppingList'
import { categoryLabel, type Product } from '../types/product'
import type { ShoppingListItem, ShoppingListStatus, ShoppingSuggestion, SuggestionReason } from '../types/shoppingList'

type Notice = { text: string; tone: MessageTone }
const reasonLabels: Record<SuggestionReason, string> = { running_low: 'Running low', out_of_stock: 'Out of stock' }
type ShoppingListProps = { products: Product[] }

export function ShoppingList({ products }: ShoppingListProps) {
  const [items, setItems] = useState<ShoppingListItem[]>([])
  const [completedOpen, setCompletedOpen] = useState(false)
  const [selectedProductId, setSelectedProductId] = useState('')
  const [notice, setNotice] = useState<Notice | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  /** Menu do item aberto no celular (Feature 021): um por vez. */
  const [openMenuId, setOpenMenuId] = useState<string | null>(null)
  /** Confirmação de "Finish shopping" aberta: o ciclo tira da lista tudo o que não é fixo. */
  const [confirmingFinish, setConfirmingFinish] = useState(false)
  /** Sugestões da despensa (Feature 027): a falha da carga só afeta a seção. */
  const [suggestions, setSuggestions] = useState<ShoppingSuggestion[]>([])
  const [suggestionError, setSuggestionError] = useState<string | null>(null)
  const pending = useRef(false)
  const initialRequest = useRef<ReturnType<typeof listShoppingList> | null>(null)
  const initialSuggestions = useRef<ReturnType<typeof fetchSuggestions> | null>(null)

  useEffect(() => {
    let active = true
    if (!initialRequest.current) initialRequest.current = listShoppingList()
    void initialRequest.current.then((current) => {
      if (!active) return
      if (current.ok) setItems(current.items)
      else setLoadError(current.message)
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

  /** Feature 041: recarrega a lista para mostrar as fotos novas, sem tocar em erro nem em mutação em andamento. */
  async function refreshPhotos() {
    const current = await listShoppingList()
    if (current.ok && !pending.current) setItems(current.items)
  }
  usePhotoSync(items.some((item) => item.photoPending === true), refreshPhotos)

  async function recoverList() {
    const current = await listShoppingList()
    if (current.ok) {
      setItems(current.items)
      setLoadError(null)
    } else {
      setLoadError(current.authExpired ? 'Current state is unknown. Please sign in again.' : 'Current state is unknown.')
    }
  }

  async function refreshSuggestions() {
    const current = await fetchSuggestions()
    if (current.ok) {
      setSuggestions(current.suggestions)
      setSuggestionError(null)
    } else {
      setSuggestionError(current.message)
    }
  }

  async function keepSuggestion(suggestion: ShoppingSuggestion) {
    await runMutation(async () => {
      const result = await addShoppingListItem(suggestion.productId)
      setNotice({ text: result.message, tone: result.outcome === 'success' ? 'success' : 'error' })
      if (result.outcome !== 'rejected') {
        await Promise.all([recoverList(), refreshSuggestions()])
      }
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

  async function runMutation(action: () => Promise<void>) {
    if (pending.current) return
    pending.current = true
    setBusy(true)
    setNotice(null)
    try {
      await action()
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  async function addItem() {
    if (!selectedProductId) return
    await runMutation(async () => {
      const result = await addShoppingListItem(selectedProductId)
      setNotice({ text: result.message, tone: result.outcome === 'success' ? 'success' : 'error' })
      if (result.outcome === 'success') {
        setItems((current) => current.some((item) => item.id === result.value.id)
          ? current.map((item) => item.id === result.value.id ? result.value : item)
          : [...current, result.value])
        setSelectedProductId('')
        await refreshSuggestions()
      } else if (result.outcome === 'unknown') {
        await Promise.all([recoverList(), refreshSuggestions()])
      }
    })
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
    document.getElementById(`item-more-${item.id}`)?.focus()
  }

  function renderSuggestions() {
    if (suggestionError) return <Message tone="error">{suggestionError}</Message>
    if (suggestions.length === 0) return null
    return (
      <section aria-label="Suggested items" className="suggestions">
        <h3>Suggested</h3>
        <p className="subtitle">Suggested from your pantry. It can be wrong.</p>
        <List>
          {suggestions.map((suggestion) => (
            <ListItem key={suggestion.productId} className="suggestion-item">
              <strong>{suggestion.name}</strong>
              <span>{categoryLabel(suggestion.category)} — {suggestion.unit}</span>
              <span className={`pantry-status pantry-status--${suggestion.reason}`}>{reasonLabels[suggestion.reason]}</span>
              <div className="suggestion-actions">
                <Button type="button" disabled={busy} aria-label={`Keep ${suggestion.name} on the list`}
                  onClick={() => void keepSuggestion(suggestion)}>Keep</Button>
                <Button type="button" variant="secondary" disabled={busy}
                  aria-label={`Remove ${suggestion.name} from suggestions`}
                  onClick={() => void removeSuggestion(suggestion)}>Remove</Button>
              </div>
            </ListItem>
          ))}
        </List>
      </section>
    )
  }

  function renderItems(status: ShoppingListStatus, title: string) {
    const matchingItems = items.filter((item) => item.status === status)
    const collapsible = status === 'completed' && matchingItems.length > 0
    return (
      <section aria-label={`${title} items`}>
        {collapsible ? (
          <h3>
            <Button type="button" variant="secondary" className="completed-toggle" aria-expanded={completedOpen}
              aria-controls="completed-items" onClick={() => setCompletedOpen((open) => !open)}>
              {title} ({matchingItems.length})
            </Button>
          </h3>
        ) : <h3>{title}</h3>}
        {matchingItems.length === 0 ? <EmptyState>No {title.toLowerCase()} items.</EmptyState> : collapsible && !completedOpen ? null : (
          <List id={collapsible ? 'completed-items' : undefined}>
            {matchingItems.map((item) => (
              <ListItem key={item.id} className={`shopping-item has-thumb${status === 'completed' ? ' shopping-item--completed' : ''}`}>
                <ProductThumb category={item.category} photoUrl={item.photoUrl} />
                <strong>{item.name}</strong>
                <span>{categoryLabel(item.category)} — {item.unit}</span>
                <span>{title}</span>
                {item.fixed && <span className="badge badge--fixed">Fixed</span>}
                <Button type="button" variant="secondary" className="item-status" disabled={busy}
                  aria-label={`${status === 'necessary' ? 'Complete' : 'Mark necessary'} ${item.name}`}
                  onClick={() => void changeStatus(item, status === 'necessary' ? 'completed' : 'necessary')}>
                  {status === 'necessary' ? 'Mark completed' : 'Mark necessary'}
                </Button>
                <Button type="button" variant="secondary" className="item-more" id={`item-more-${item.id}`}
                  aria-label={`More actions for ${item.name}`} aria-expanded={openMenuId === item.id}
                  aria-controls={`item-menu-${item.id}`}
                  onClick={() => setOpenMenuId((open) => open === item.id ? null : item.id)}
                  onKeyDown={(event) => { if (event.key === 'Escape' && openMenuId === item.id) closeMenu(item) }}>More</Button>
                <div id={`item-menu-${item.id}`} className={`item-menu${openMenuId === item.id ? ' item-menu--open' : ''}`}
                  onKeyDown={(event) => { if (event.key === 'Escape') closeMenu(item) }}>
                  <Button type="button" variant="secondary" disabled={busy} aria-pressed={item.fixed}
                    aria-label={`${item.fixed ? 'Remove fixed mark from' : 'Mark as fixed'} ${item.name}`}
                    onClick={() => { setOpenMenuId(null); void changeFixed(item) }}>
                    {item.fixed ? 'Remove fixed mark' : 'Mark as fixed'}
                  </Button>
                  <Button type="button" variant="danger" disabled={busy}
                    aria-label={`Remove ${item.name} from shopping list`}
                    onClick={() => { setOpenMenuId(null); void removeItem(item) }}>Remove</Button>
                </div>
              </ListItem>
            ))}
          </List>
        )}
      </section>
    )
  }

  return (
    <Panel id="shopping-list">
      <div className="panel-heading">
        <h2>Shopping list</h2>
        <p className="subtitle">Items your family needs to get.</p>
      </div>
      <form className="form inline-form" onSubmit={(event) => { event.preventDefault(); void addItem() }}>
        <label className="field">
          <span>Product</span>
          <select aria-label="Product" value={selectedProductId} disabled={loading || busy || products.length === 0}
            onChange={(event) => setSelectedProductId(event.target.value)}>
            <option value="">Select a product</option>
            {products.map((product) => (
              <option key={product.id} value={product.id}>{product.name} — {categoryLabel(product.category)} — {product.unit}</option>
            ))}
          </select>
        </label>
        <div className="form-actions">
          <Button type="submit" disabled={loading || busy || !selectedProductId}>Add to list</Button>
          <Button type="button" variant="secondary" disabled={loading || busy || !selectedProductId}
            onClick={() => { setSelectedProductId(''); setNotice(null) }}>Cancel</Button>
        </div>
      </form>
      {loading ? <Message>Loading shopping list...</Message> : (
        <>
          {renderSuggestions()}
          {loadError && <Message tone="error">{loadError}</Message>}
          {!loadError && items.length === 0 ? <EmptyState>No shopping list items yet.</EmptyState> : (
            !loadError && <>{renderItems('necessary', 'Needed')}{renderItems('completed', 'Completed')}</>
          )}
          {!loadError && items.length > 0 && (confirmingFinish ? (
            <div className="delete-confirmation finish-shopping">
              <span>Finish shopping? Items not marked as fixed leave the list; fixed items are needed again.</span>
              <div className="item-actions">
                <Button type="button" variant="danger" disabled={busy} onClick={() => void finish()}>Finish</Button>
                <Button type="button" variant="secondary" disabled={busy}
                  onClick={() => { setConfirmingFinish(false); document.getElementById('finish-shopping')?.focus() }}>
                  Keep shopping
                </Button>
              </div>
            </div>
          ) : (
            <div className="item-actions finish-shopping">
              <Button type="button" id="finish-shopping" disabled={busy}
                onClick={() => { setConfirmingFinish(true); setNotice(null) }}>Finish shopping</Button>
            </div>
          ))}
        </>
      )}
      <PhotoCredit visible={items.some((item) => Boolean(item.photoUrl))} />
      {notice && <Message tone={notice.tone}>{notice.text}</Message>}
    </Panel>
  )
}
