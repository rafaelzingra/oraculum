import { useEffect, useRef, useState } from 'react'
import { createPurchase, listPurchases, normalizePurchaseDecimal, validPurchaseDate } from '../services/purchase'
import { listStores } from '../services/store'
import { categoryLabel, type Product } from '../types/product'
import type { Purchase, PurchaseInput } from '../types/purchase'
import type { Store } from '../types/store'
import { Button, Field, Message, Panel, type MessageTone } from './Visual'
import { PurchaseList } from './PurchaseList'
import { ReceiptImport } from './ReceiptImport'

type DraftItem = { productId: string; quantity: string; unitPrice: string }
type Notice = { text: string; tone: MessageTone }
const blankItem = (): DraftItem => ({ productId: '', quantity: '', unitPrice: '' })

export function PurchaseRegistration({ catalogProducts: products, catalogState, onCatalogChanged }: {
  catalogProducts: Product[]
  catalogState: { loading: boolean; error: string | null }
  onCatalogChanged?: () => void
}) {
  const [stores, setStores] = useState<Store[]>([])
  const [purchases, setPurchases] = useState<Purchase[]>([])
  const [date, setDate] = useState('')
  const [storeId, setStoreId] = useState('')
  const [items, setItems] = useState<DraftItem[]>([blankItem()])
  const [notice, setNotice] = useState<Notice | null>(null)
  const [dependencyError, setDependencyError] = useState<string | null>(null)
  const [purchaseError, setPurchaseError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(true)
  const [uncertain, setUncertain] = useState(false)
  const pending = useRef(true)
  const active = useRef(false)
  const initial = useRef<Promise<[Awaited<ReturnType<typeof listStores>>, Awaited<ReturnType<typeof listPurchases>>]> | null>(null)

  useEffect(() => {
    active.current = true
    if (!initial.current) initial.current = Promise.all([listStores(), listPurchases()])
    void initial.current.then(([storeResult, purchaseResult]) => {
      if (!active.current) return
      if (storeResult.ok) setStores(storeResult.stores)
      else setDependencyError(storeResult.message)
      if (purchaseResult.ok) setPurchases(purchaseResult.purchases)
      else setPurchaseError(purchaseResult.message)
      pending.current = false
      setLoading(false)
      setBusy(false)
    })
    return () => { active.current = false }
  }, [])

  function resetForm() {
    setDate('')
    setStoreId('')
    setItems([blankItem()])
  }

  function changeItem(index: number, patch: Partial<DraftItem>) {
    setItems((current) => current.map((item, i) => i === index ? { ...item, ...patch } : item))
  }

  async function submit() {
    if (pending.current) return
    const parsed = items.map((item) => ({
      productId: item.productId,
      quantity: normalizePurchaseDecimal(item.quantity, 'quantity'),
      unitPrice: normalizePurchaseDecimal(item.unitPrice, 'price'),
    }))
    if (!validPurchaseDate(date) || !stores.some((store) => store.id === storeId)
      || parsed.some((item) => !products.some((product) => product.id === item.productId)
        || item.quantity === null || item.unitPrice === null)) {
      setNotice({ text: 'Enter a valid date, store, product, quantity and unit price.', tone: 'error' })
      return
    }
    const input: PurchaseInput = {
      date, storeId, items: parsed.map((item) => ({
        productId: item.productId, quantity: item.quantity!, unitPrice: item.unitPrice!,
      })),
    }
    pending.current = true
    setBusy(true)
    setNotice(null)
    try {
      const result = await createPurchase(input, products, stores)
      if (!active.current) return
      setNotice({
        text: result.outcome === 'rejected' ? `Purchase was not created. ${result.message}` : result.message,
        tone: result.outcome === 'success' ? 'success' : 'error',
      })
      if (result.outcome === 'success') {
        setPurchases((current) => [...current, result.value])
        resetForm()
      } else if (result.outcome === 'unknown') {
        setUncertain(true)
        const current = await listPurchases()
        if (!active.current) return
        if (current.ok) {
          setPurchases(current.purchases)
          setPurchaseError(null)
        } else {
          setPurchaseError(current.authExpired ? 'Current state is unknown. Please sign in again.' : 'Current state is unknown.')
        }
      }
    } finally {
      pending.current = false
      if (active.current) setBusy(false)
    }
  }

  async function refreshAfterUncertainImport() {
    const current = await listPurchases()
    if (!active.current) return
    if (current.ok) {
      setPurchases(current.purchases)
      setPurchaseError(null)
    } else {
      setPurchaseError(current.authExpired ? 'Current state is unknown. Please sign in again.' : 'Current state is unknown.')
    }
  }

  function openManualRegistration() {
    resetForm()
    const panel = document.getElementById('register-purchase')
    panel?.scrollIntoView({ block: 'start' })
    panel?.querySelector<HTMLInputElement>('input')?.focus()
  }

  return (
    <>
      {!loading && !catalogState.loading && !dependencyError && !catalogState.error && (
        <ReceiptImport products={products} stores={stores} onManual={openManualRegistration}
          onUncertain={() => void refreshAfterUncertainImport()}
          onImported={(purchase, created) => {
            setPurchases((current) => [...current, purchase])
            if (created.store) setStores((current) => [...current, purchase.store])
            if (created.products) onCatalogChanged?.()
          }} />
      )}
      <Panel id="register-purchase">
        <div className="panel-heading"><h2>Register purchase</h2></div>
        {dependencyError && <Message tone="error">{dependencyError}</Message>}
        {catalogState.error && <Message tone="error">Purchase product selection unavailable. See Products for details.</Message>}
        {!loading && !catalogState.loading && !dependencyError && !catalogState.error && products.length === 0 && <Message>Add a product before registering a purchase.</Message>}
        {!loading && !dependencyError && stores.length === 0 && <Message>Add a store before registering a purchase.</Message>}
        <form className="form" onSubmit={(event) => { event.preventDefault(); void submit() }}>
          <Field label="Purchase date" type="date" value={date} onChange={(event) => setDate(event.target.value)} />
          <label className="field"><span>Purchase store</span>
            <select value={storeId} onChange={(event) => setStoreId(event.target.value)}>
              <option value="">Select a store</option>
              {stores.map((store) => <option key={store.id} value={store.id}>{store.name} — {store.id}</option>)}
            </select>
          </label>
          {items.map((item, index) => (
            <div className="form" key={index}>
              <label className="field"><span>Purchase product {index + 1}</span>
                <select value={item.productId} onChange={(event) => changeItem(index, { productId: event.target.value })}>
                  <option value="">Select a product</option>
                  {products.map((product) => <option key={product.id} value={product.id}>
                    {product.name} — {categoryLabel(product.category)} — {product.unit} — {product.id}
                  </option>)}
                </select>
              </label>
              <Field label={`Quantity ${index + 1}`} inputMode="decimal" value={item.quantity}
                onChange={(event) => changeItem(index, { quantity: event.target.value })} />
              <Field label={`Unit price ${index + 1}`} inputMode="decimal" value={item.unitPrice}
                onChange={(event) => changeItem(index, { unitPrice: event.target.value })} />
              {items.length > 1 && <Button type="button" variant="secondary" disabled={busy}
                onClick={() => setItems((current) => current.filter((_, i) => i !== index))}>Remove item {index + 1}</Button>}
            </div>
          ))}
          <Button type="button" variant="secondary" disabled={busy} onClick={() => setItems((current) => [...current, blankItem()])}>Add item</Button>
          {uncertain && <Message tone="warning">Another submission may create an additional purchase; the previous outcome remains unknown.</Message>}
          <div className="form-actions">
            <Button type="submit" disabled={busy || catalogState.loading || !!catalogState.error || !!dependencyError || products.length === 0 || stores.length === 0}>Register purchase</Button>
            <Button type="button" variant="secondary" disabled={busy} onClick={resetForm}>Cancel purchase</Button>
          </div>
        </form>
        {notice && <Message tone={notice.tone}>{notice.text}</Message>}
      </Panel>
      <PurchaseList purchases={purchases} loading={loading} error={purchaseError} />
    </>
  )
}
