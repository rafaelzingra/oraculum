import { useEffect, useRef, useState } from 'react'
import { Button, EmptyState, Field, List, ListItem, Message, Panel, type MessageTone } from '../components/Visual'
import { createStore, listStores, normalizeStoreName, validStoreName } from '../services/store'
import { listPurchases } from '../services/purchase'
import type { Purchase } from '../types/purchase'
import type { Store } from '../types/store'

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
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  const historyStores = [...stores]
  for (const purchase of purchases) {
    if (!historyStores.some((store) => store.id === purchase.store.id)) historyStores.push(purchase.store)
  }
  const historyByStore = historyStores.map((store) => ({
    store,
    purchases: purchases.filter((purchase) => purchase.store.id === store.id)
      .sort((left, right) => right.date.localeCompare(left.date)),
  }))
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
          <h2>Stores</h2>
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
                {stores.map((store) => (
                  <ListItem key={store.id}>
                    <strong>{store.name}</strong>
                    <span>{store.id}</span>
                  </ListItem>
                ))}
              </List>
            )}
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
                    <strong>{store.name}</strong>
                    <span>{store.id}</span>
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
                        <h3>{store.name}</h3>
                        <span>{store.id}</span>
                      </div>
                      {storePurchases.length === 0 ? <EmptyState>No purchases recorded for this store.</EmptyState> : (
                        <List>
                          {storePurchases.map((purchase) => (
                            <ListItem className="purchase-entry" key={purchase.id}>
                              <strong>{purchase.id}</strong>
                              <span>Purchase date: {purchase.date}</span>
                              <ul className="purchase-items">
                                {purchase.items.map((item, index) => (
                                  <li key={`${purchase.id}-${index}`}>
                                    {item.product.name} — {item.product.id} — {item.quantity.replace('.', ',')} {item.product.unit}
                                    {' — R$ '}{item.unitPrice.replace('.', ',')} / {item.product.unit}
                                  </li>
                                ))}
                              </ul>
                            </ListItem>
                          ))}
                        </List>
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
