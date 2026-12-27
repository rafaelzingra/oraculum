import { useEffect, useRef, useState } from 'react'
import { Button, EmptyState, Field, List, ListItem, LoadError, Message, Panel, type MessageTone } from '../components/Visual'
import { createStore, deleteStore, listStores, normalizeStoreName, updateStore, validStoreName } from '../services/store'
import { formatPurchaseTotal, listPurchases } from '../services/purchase'
import type { Purchase } from '../types/purchase'
import type { Store } from '../types/store'
import { PagedList } from '../components/PagedList'
import { Pagination } from '../components/Pagination'
import { disambiguate } from '../labels'
import { usePagination } from '../pagination'
import { useI18n } from '../i18n/I18nContext'
import { useLanguageChange } from '../i18n/useLanguageChange'
import { translate } from '../i18n/translate'
import { formatDate, formatDecimalText, formatMoney } from '../i18n/format'

type Notice = { text: string; tone: MessageTone }

/** Compra do histórico por mercado: recolhida (data e total) até o toque; desmonta na troca de página, voltando recolhida. */
function MarketPurchase({ purchase }: { purchase: Purchase }) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const label = { date: formatDate(purchase.date), store: purchase.store.name }
  return (
    <ListItem className="purchase-entry">
      <button type="button" className="purchase-summary" aria-expanded={open} aria-controls={`market-purchase-${purchase.id}`}
        aria-label={t(open ? 'purchase.collapse' : 'purchase.expand', label)} onClick={() => setOpen((current) => !current)}>
        <strong>{formatDate(purchase.date)}</strong>
        <strong>{formatPurchaseTotal(purchase.total)}</strong>
      </button>
      {open && (
        <div className="purchase-details" id={`market-purchase-${purchase.id}`}>
          <ul className="purchase-items">
            {purchase.items.map((item, index) => (
              <li key={`${purchase.id}-${index}`}>
                {t('purchase.item_line', { name: item.product.name, quantity: formatDecimalText(item.quantity), unit: item.product.unit, price: formatMoney(Number(item.unitPrice)) })}
              </li>
            ))}
          </ul>
        </div>
      )}
    </ListItem>
  )
}

export function StorePage({ headingLevel = 1 }: { headingLevel?: 1 | 2 } = {}) {
  const { t } = useI18n()
  const Heading = headingLevel === 2 ? 'h2' : 'h1'
  const [stores, setStores] = useState<Store[]>([])
  const [purchases, setPurchases] = useState<Purchase[]>([])
  const [name, setName] = useState('')
  const [notice, setNotice] = useState<Notice | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [purchaseError, setPurchaseError] = useState<string | null>(null)
  const [storesExpired, setStoresExpired] = useState(false)
  const [purchaseExpired, setPurchaseExpired] = useState(false)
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
        setStoresExpired(storeResult.authExpired === true)
      }
      if (purchaseResult.ok) {
        setPurchases(purchaseResult.purchases)
        setPurchaseError(null)
      } else {
        setPurchaseError(purchaseResult.message)
        setPurchaseExpired(purchaseResult.authExpired === true)
      }
      pending.current = false
      setLoading(false)
      setHistoryLoading(false)
      setBusy(false)
    })
    return () => { active = false }
  }, [])

  // Troca de idioma: avisos em estado voltam no idioma antigo; limpa e relê só o que falhou.
  useLanguageChange(() => {
    setNotice(null)
    setItemNotice(null)
    if (loadError) void retryStores()
    if (purchaseError) void retryPurchases()
  })

  /** "Tentar de novo" dos mercados: repete só a leitura dos mercados. */
  async function retryStores() {
    setLoadError(null)
    setStoresExpired(false)
    const result = await listStores()
    if (result.ok) setStores(result.stores)
    else { setLoadError(result.message); setStoresExpired(result.authExpired === true) }
  }

  /** "Tentar de novo" do histórico: repete só a leitura das compras. */
  async function retryPurchases() {
    setPurchaseError(null)
    setPurchaseExpired(false)
    const result = await listPurchases()
    if (result.ok) setPurchases(result.purchases)
    else { setPurchaseError(result.message); setPurchaseExpired(result.authExpired === true) }
  }

  async function submit() {
    if (pending.current) return
    if (!validStoreName(name)) {
      setNotice({ text: t('store.name_length'), tone: 'error' })
      return
    }
    const normalized = normalizeStoreName(name)
    pending.current = true
    setBusy(true)
    setNotice(null)
    try {
      const result = await createStore(normalized)
      setNotice({
        text: result.outcome === 'rejected' ? t('store.not_created', { message: result.message }) : result.message,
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
      setLoadError(translate(current.authExpired ? 'app.state_unknown_sign_in' : 'app.state_unknown'))
      setStoresExpired(current.authExpired === true)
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
      setNotice({ text: t('store.deleted'), tone: 'success' })
    } else if (result.outcome === 'rejected') {
      setItemNotice({ id: store.id, text: result.message, tone: 'error' })
    } else {
      setItemNotice(null)
      setNotice(result.outcome === 'missing'
        ? { text: t('store.gone'), tone: 'error' }
        : { text: result.authExpired ? t('mutation.unknown_sign_in') : t('mutation.unknown'), tone: 'error' })
      await refresh()
    }
  })

  /** US3: corrigir o nome; o histórico desta tela passa a mostrar o nome novo. */
  const saveEdit = (draft: { id: string; name: string }) => exclusive(async () => {
    if (!validStoreName(draft.name)) {
      setItemNotice({ id: draft.id, text: t('store.name_length'), tone: 'error' })
      return
    }
    const result = await updateStore(draft.id, normalizeStoreName(draft.name))
    if (result.outcome === 'success') {
      const updated = result.value
      setStores((current) => current.map((store) => store.id === updated.id ? updated : store))
      setPurchases((current) => current.map((purchase) => purchase.store.id === updated.id
        ? { ...purchase, store: { ...purchase.store, name: updated.name } } : purchase))
      setEditing(null)
      setItemNotice({ id: draft.id, text: t('store.updated'), tone: 'success' })
    } else if (result.outcome === 'rejected') {
      setItemNotice({ id: draft.id, text: result.message, tone: 'error' })
    } else {
      setEditing(null)
      setItemNotice(null)
      setNotice(result.outcome === 'missing'
        ? { text: t('store.gone'), tone: 'error' }
        : { text: result.authExpired ? t('mutation.unknown_sign_in') : t('mutation.unknown'), tone: 'error' })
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
          <Heading><span className="page-emoji" aria-hidden="true">🏪</span>{t('store.title')}</Heading>
        </div>
      </div>
      <Panel>
        <div className="panel-heading">
          <h2 tabIndex={-1} ref={pagination.headingRef}>{t('store.list_title')}</h2>
        </div>
        <form className="form store-form" onSubmit={(event) => { event.preventDefault(); void submit() }}>
          <Field label={t('store.name')} value={name} onChange={(event) => setName(event.target.value)} />
          {uncertain && <Message tone="warning">{t('store.uncertain')}</Message>}
          <div className="form-actions">
            <Button type="submit" disabled={busy}>{t('store.add')}</Button>
            <Button type="button" variant="secondary" disabled={busy} onClick={() => setName('')}>{t('store.cancel_form')}</Button>
          </div>
        </form>
        {loading ? <Message>{t('store.loading')}</Message> : (
          <>
            {loadError && <LoadError message={loadError} busy={busy} canRetry={!storesExpired} onRetry={() => void exclusive(retryStores)} />}
            {stores.length === 0 ? !loadError && <EmptyState>{t('store.empty')}</EmptyState> : (
              <List>
                {pagination.pageItems.map((store) => (
                  <ListItem key={store.id} className="catalog-item">
                    {editing?.id === store.id ? (
                      <form className="form store-form" onSubmit={(event) => { event.preventDefault(); void saveEdit(editing) }}>
                        <Field label={t('store.edit_name')} value={editing.name}
                          onChange={(event) => setEditing({ ...editing, name: event.target.value })} />
                        <div className="form-actions">
                          <Button type="submit" disabled={busy} aria-label={t('store.save_changes')}>{t('store.save')}</Button>
                          <Button type="button" variant="secondary" disabled={busy} aria-label={t('store.cancel_changes')}
                            onClick={() => { setEditing(null); setItemNotice(null) }}>{t('store.cancel')}</Button>
                        </div>
                      </form>
                    ) : (
                      <>
                        <strong>{disambiguate(stores, store)}</strong>
                        {confirming === store.id ? (
                          <div className="delete-confirmation">
                            <span>{t('store.delete_question', { name: disambiguate(stores, store) })}</span>
                            <div className="item-actions">
                              <Button type="button" variant="danger" disabled={busy} aria-label={t('store.confirm_delete', { name: disambiguate(stores, store) })}
                                onClick={() => void confirmDelete(store)}>{t('store.delete')}</Button>
                              <Button type="button" variant="secondary" disabled={busy} aria-label={t('store.keep_aria', { name: disambiguate(stores, store) })}
                                onClick={() => setConfirming(null)}>{t('store.keep')}</Button>
                            </div>
                          </div>
                        ) : (
                          <div className="item-actions">
                            <Button type="button" variant="secondary" disabled={busy} aria-label={t('store.edit_aria', { name: disambiguate(stores, store) })}
                              onClick={() => { setEditing({ id: store.id, name: store.name }); setItemNotice(null); setConfirming(null) }}>{t('store.edit')}</Button>
                            <Button type="button" variant="danger" disabled={busy} aria-label={t('store.delete_aria', { name: disambiguate(stores, store) })}
                              onClick={() => { setConfirming(store.id); setItemNotice(null) }}>{t('store.delete')}</Button>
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
          <h2>{t('store.recent_title')}</h2>
        </div>
        {historyLoading ? <Message>{t('store.recent_loading')}</Message> : loadError || purchaseError
          ? <Message tone="error">{t('store.recent_failed')}</Message>
          : mostRecentPurchaseDate === '' ? <EmptyState>{t('store.recent_empty')}</EmptyState> : (
            <>
              <p>{t('store.recent_date', { date: formatDate(mostRecentPurchaseDate) })}</p>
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
          <h2>{t('store.history_title')}</h2>
        </div>
        {historyLoading ? <Message>{t('store.history_loading')}</Message> : (
          <>
            {loadError && <LoadError message={t('store.history_unavailable')} busy={busy} canRetry={!storesExpired} onRetry={() => void exclusive(retryStores)} />}
            {purchaseError && <LoadError message={purchaseError} busy={busy} canRetry={!purchaseExpired} onRetry={() => void exclusive(retryPurchases)} />}
            {loadError || purchaseError ? null : purchases.length === 0
              ? <EmptyState>{t('store.history_empty')}</EmptyState>
              : (
                <div className="market-history">
                  {historyByStore.map(({ store, purchases: storePurchases }) => (
                    <section className="market-history-store" key={store.id}>
                      <div className="panel-heading">
                        <h3>{disambiguate(historyStores, store)}</h3>
                      </div>
                      {storePurchases.length === 0 ? <EmptyState>{t('store.history_store_empty')}</EmptyState> : (
                        <PagedList items={storePurchases} render={(purchase) => (
                            <MarketPurchase key={purchase.id} purchase={purchase} />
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
