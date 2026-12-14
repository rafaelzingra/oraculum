import { useEffect, useRef, useState } from 'react'
import { Button, EmptyState, Field, List, ListItem, Message, Panel, type MessageTone } from '../components/Visual'
import { createStore, deleteStore, listStores, normalizeStoreName, updateStore, validStoreName } from '../services/store'
import { listPurchases } from '../services/purchase'
import type { Purchase } from '../types/purchase'
import type { Store } from '../types/store'
import { PagedList } from '../components/PagedList'
import { Pagination } from '../components/Pagination'
import { disambiguate, purchaseLabel } from '../labels'
import { usePagination } from '../pagination'

type Notice = { text: string; tone: MessageTone }

export function StorePage() {
  const [stores, setStores] = useState<Store[]>([])
  const [purchases, setPurchases] = useState<Purchase[]>([])
  const [name, setName] = useState('')
  const [notice, setNotice] = useState<Notice | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [purchaseError, setPurchaseError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [historyLoading, setHistoryLoading] = useState(true)
  const [busy, setBusy] = useState(true)
  const [uncertain, setUncertain] = useState(false)
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(null)
  const [itemNotice, setItemNotice] = useState<(Notice & { id: string }) | null>(null)
  const [confirming, setConfirming] = useState<string | null>(null)
  const pending = useRef(true)
  const initialRequest = useRef<Promise<[
    Awaited<ReturnType<typeof listStores>>,
    Awaited<ReturnType<typeof listPurchases>>,
  ]> | null>(null)

  useEffect(() => {
    let active = true
    if (!initialRequest.current) initialRequest.current = Promise.all([listStores(), listPurchases()])
    void initialRequest.current.then(([storeResult, purchaseResult]) => {
      if (!active) return
      if (storeResult.ok) {
        setStores(storeResult.stores)
        setLoadError(null)
      } else {
        setLoadError(storeResult.message)
      }
      if (purchaseResult.ok) {
        setPurchases(purchaseResult.purchases)
        setPurchaseError(null)
      } else {
        setPurchaseError(purchaseResult.message)
      }
      pending.current = false
      setLoading(false)
      setHistoryLoading(false)
      setBusy(false)
    })
    return () => { active = false }
  }, [])

  async function submit() {
    if (pending.current) return
    if (!validStoreName(name)) {
      setNotice({ text: 'Store name must contain 2 to 50 characters.', tone: 'error' })
      return
    }
    const normalized = normalizeStoreName(name)
    pending.current = true
    setBusy(true)
    setNotice(null)
    try {
      const result = await createStore(normalized)
      setNotice({
        text: result.outcome === 'rejected' ? `Store was not created. ${result.message}` : result.message,
        tone: result.outcome === 'success' ? 'success' : 'error',
      })
      if (result.outcome === 'success') {
        setStores((current) => [...current, result.value])
        setName('')
      } else if (result.outcome === 'unknown') {
        setUncertain(true)
        await refresh()
      }
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  async function refresh() {
    const current = await listStores()
    if (current.ok) {
      setStores(current.stores)
      setLoadError(null)
    } else {
      setLoadError(current.authExpired
        ? 'Current state is unknown. Please sign in again.'
        : 'Current state is unknown.')
    }
  }

  /** Uma ação por vez na tela, contra clique duplo (Spec, Edge Cases). */
  async function exclusive(action: () => Promise<void>) {
    if (pending.current) return
    pending.current = true
    setBusy(true)
    try {
      await action()
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

/** US4: excluir com confirmação; o que está em uso é recusado dizendo onde (Grill Q3). */
  const confirmDelete = (store: Store) => exclusive(async () => {
    const result = await deleteStore(store.id)
    setConfirming(null)
    if (result.outcome === 'success') {
      const remaining = stores.filter((item) => item.id !== store.id)
      setStores(remaining)
      setItemNotice(null)
      setNotice({ text: 'Store deleted.', tone: 'success' })
    } else if (result.outcome === 'rejected') {
      setItemNotice({ id: store.id, text: result.message, tone: 'error' })
    } else {
      setItemNotice(null)
      setNotice(result.outcome === 'missing'
        ? { text: 'This store no longer exists.', tone: 'error' }
        : { text: result.authExpired ? 'Outcome unknown. Please sign in again.' : 'Outcome unknown.', tone: 'error' })
      await refresh()
    }
  })

  /** US3: corrigir o nome; o histórico desta tela passa a mostrar o nome novo. */
  const saveEdit = (draft: { id: string; name: string }) => exclusive(async () => {
    if (!validStoreName(draft.name)) {
      setItemNotice({ id: draft.id, text: 'Store name must contain 2 to 50 characters.', tone: 'error' })
      return
    }
    const result = await updateStore(draft.id, normalizeStoreName(draft.name))
    if (result.outcome === 'success') {
      const updated = result.value
      setStores((current) => current.map((store) => store.id === updated.id ? updated : store))
      setPurchases((current) => current.map((purchase) => purchase.store.id === updated.id
        ? { ...purchase, store: { ...purchase.store, name: updated.name } } : purchase))
      setEditing(null)
      setItemNotice({ id: draft.id, text: 'Store updated.', tone: 'success' })
    } else if (result.outcome === 'rejected') {
      setItemNotice({ id: draft.id, text: result.message, tone: 'error' })
    } else {
      setEditing(null)
      setItemNotice(null)
      setNotice(result.outcome === 'missing'
        ? { text: 'This store no longer exists.', tone: 'error' }
        : { text: result.authExpired ? 'Outcome unknown. Please sign in again.' : 'Outcome unknown.', tone: 'error' })
      await refresh()
    }
  })

  const historyStores = [...stores]
  for (const purchase of purchases) {
    if (!historyStores.some((store) => store.id === purchase.store.id)) historyStores.push(purchase.store)
  }
  const historyByStore = historyStores.map((store) => ({
    store,
    purchases: purchases.filter((purchase) => purchase.store.id === store.id)
      .sort((left, right) => right.date.localeCompare(left.date)),
  }))
  const pagination = usePagination<Store, HTMLHeadingElement>(stores)
  const mostRecentPurchaseDate = purchases.reduce(
    (latest, purchase) => purchase.date > latest ? purchase.date : latest,
    '',
  )
  const mostRecentStores = mostRecentPurchaseDate
    ? historyStores.filter((store) => purchases.some((purchase) =>
      purchase.store.id === store.id && purchase.date === mostRecentPurchaseDate))
    : []

  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Markets</h1>
          <p className="subtitle">Manage your family's stores and markets.</p>
        </div>
      </div>
      <Panel>
        <div className="panel-heading">
          <h2 tabIndex={-1} ref={pagination.headingRef}>Stores</h2>
          <p className="subtitle">Stores registered for your family.</p>
        </div>
        <form className="form" onSubmit={(event) => { event.preventDefault(); void submit() }}>
          <Field label="Store name" value={name} onChange={(event) => setName(event.target.value)} />
          {uncertain && <Message tone="warning">Another submission may create an additional store; the previous outcome remains unknown.</Message>}
          <div className="form-actions">
            <Button type="submit" disabled={busy}>Add store</Button>
            <Button type="button" variant="secondary" disabled={busy} onClick={() => setName('')}>Cancel store</Button>
          </div>
        </form>
        {loading ? <Message>Loading stores...</Message> : (
          <>
            {loadError && <Message tone="error">{loadError}</Message>}
            {stores.length === 0 ? !loadError && <EmptyState>No stores yet.</EmptyState> : (
              <List>
                {pagination.pageItems.map((store) => (
                  <ListItem key={store.id} className="catalog-item">
                    {editing?.id === store.id ? (
                      <form className="form" onSubmit={(event) => { event.preventDefault(); void saveEdit(editing) }}>
                        <Field label="Edit store name" value={editing.name}
                          onChange={(event) => setEditing({ ...editing, name: event.target.value })} />
                        <div className="form-actions">
                          <Button type="submit" disabled={busy} aria-label="Save store changes">Save</Button>
                          <Button type="button" variant="secondary" disabled={busy} aria-label="Cancel store changes"
                            onClick={() => { setEditing(null); setItemNotice(null) }}>Cancel</Button>
                        </div>
                      </form>
                    ) : (
                      <>
                        <strong>{disambiguate(stores, store)}</strong>
                        {confirming === store.id ? (
                          <div className="delete-confirmation">
                            <span>Delete {disambiguate(stores, store)}?</span>
                            <div className="item-actions">
                              <Button type="button" variant="danger" disabled={busy} aria-label={`Confirm delete ${disambiguate(stores, store)}`}
                                onClick={() => void confirmDelete(store)}>Delete</Button>
                              <Button type="button" variant="secondary" disabled={busy} aria-label={`Keep ${disambiguate(stores, store)}`}
                                onClick={() => setConfirming(null)}>Keep</Button>
                            </div>
                          </div>
                        ) : (
                          <div className="item-actions">
                            <Button type="button" variant="secondary" disabled={busy} aria-label={`Edit ${disambiguate(stores, store)}`}
                              onClick={() => { setEditing({ id: store.id, name: store.name }); setItemNotice(null); setConfirming(null) }}>Edit</Button>
                            <Button type="button" variant="danger" disabled={busy} aria-label={`Delete ${disambiguate(stores, store)}`}
                              onClick={() => { setConfirming(store.id); setItemNotice(null) }}>Delete</Button>
                          </div>
                        )}
                      </>
                    )}
                    {itemNotice?.id === store.id && <Message tone={itemNotice.tone}>{itemNotice.text}</Message>}
                  </ListItem>
                ))}
              </List>
            )}
            {stores.length > 0 && <Pagination pagination={pagination} />}
          </>
        )}
        {notice && <Message tone={notice.tone}>{notice.text}</Message>}
      </Panel>
      <Panel className="recent-market">
        <div className="panel-heading">
          <h2>Most recently used</h2>
        </div>
        {historyLoading ? <Message>Loading recent market...</Message> : loadError || purchaseError
          ? <Message tone="error">Most recent market is unavailable because a required query failed.</Message>
          : mostRecentPurchaseDate === '' ? <EmptyState>No recent market to show.</EmptyState> : (
            <>
              <p>Most recent purchase date: {mostRecentPurchaseDate}</p>
              <List>
                {mostRecentStores.map((store) => (
                  <ListItem key={store.id}>
                    <strong>{disambiguate(historyStores, store)}</strong>
                  </ListItem>
                ))}
              </List>
            </>
          )}
      </Panel>
      <Panel>
        <div className="panel-heading">
          <h2>Purchase history</h2>
          <p className="subtitle">Purchases registered by store.</p>
        </div>
        {historyLoading ? <Message>Loading purchase history...</Message> : (
          <>
            {loadError && <Message tone="error">Purchase history unavailable because stores could not be loaded.</Message>}
            {purchaseError && purchaseError !== loadError && <Message tone="error">{purchaseError}</Message>}
            {loadError || purchaseError ? null : purchases.length === 0
              ? <EmptyState>No purchases recorded yet.</EmptyState>
              : (
                <div className="market-history">
                  {historyByStore.map(({ store, purchases: storePurchases }) => (
                    <section className="market-history-store" key={store.id}>
                      <div className="panel-heading">
                        <h3>{disambiguate(historyStores, store)}</h3>
                      </div>
                      {storePurchases.length === 0 ? <EmptyState>No purchases recorded for this store.</EmptyState> : (
                        <PagedList items={storePurchases} render={(purchase) => (
                            <ListItem className="purchase-entry" key={purchase.id}>
                              <strong>{purchaseLabel(purchase)}</strong>
                              <span>Purchase date: {purchase.date}</span>
                              <ul className="purchase-items">
                                {purchase.items.map((item, index) => (
                                  <li key={`${purchase.id}-${index}`}>
                                    {item.product.name} — {item.quantity.replace('.', ',')} {item.product.unit}
                                    {' — R$ '}{item.unitPrice.replace('.', ',')} / {item.product.unit}
                                  </li>
                                ))}
                              </ul>
                            </ListItem>
                          )} />
                      )}
                    </section>
                  ))}
                </div>
              )}
          </>
        )}
      </Panel>
    </>
  )
}
