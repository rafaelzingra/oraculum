import { useEffect, useRef, useState } from 'react'
import { createPantryEntry, listPantry, normalizePantryQuantity } from '../services/pantry'
import { listProducts } from '../services/product'
import { categoryLabel, type Product } from '../types/product'
import type { PantryProduct } from '../types/pantry'
import { Button, EmptyState, Field, List, ListItem, Message, Panel, type MessageTone } from '../components/Visual'

type Notice = { text: string; tone: MessageTone }

export function PantryPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [pantry, setPantry] = useState<PantryProduct[]>([])
  const [productError, setProductError] = useState<string | null>(null)
  const [pantryError, setPantryError] = useState<string | null>(null)
  const [productLoading, setProductLoading] = useState(true)
  const [pantryLoading, setPantryLoading] = useState(true)
  const [productId, setProductId] = useState('')
  const [quantity, setQuantity] = useState('')
  const [notice, setNotice] = useState<Notice | null>(null)
  const [uncertain, setUncertain] = useState(false)
  const [busy, setBusy] = useState(true)
  const pending = useRef(true)
  const active = useRef(false)
  const initial = useRef<Promise<[Awaited<ReturnType<typeof listProducts>>, Awaited<ReturnType<typeof listPantry>>]> | null>(null)

  useEffect(() => {
    active.current = true
    if (!initial.current) initial.current = Promise.all([listProducts(), listPantry()])
    void initial.current.then(([productResult, pantryResult]) => {
      if (!active.current) return
      if (productResult.ok) setProducts(productResult.products)
      else setProductError(productResult.message)
      if (pantryResult.ok) setPantry(pantryResult.pantry)
      else setPantryError(pantryResult.message)
      pending.current = false
      setProductLoading(false)
      setPantryLoading(false)
      setBusy(false)
    })
    return () => { active.current = false }
  }, [])

  function resetForm() {
    setProductId('')
    setQuantity('')
  }

  async function submit() {
    if (pending.current) return
    const normalizedQuantity = normalizePantryQuantity(quantity)
    if (!products.some((product) => product.id === productId) || !normalizedQuantity) {
      setNotice({ text: 'Select a product and enter a valid received quantity.', tone: 'error' })
      return
    }
    pending.current = true
    setBusy(true)
    setNotice(null)
    try {
      const result = await createPantryEntry({ productId, quantity: normalizedQuantity }, products)
      if (!active.current) return
      if (result.outcome === 'rejected') {
        setNotice({ text: `Entry was not registered. ${result.message}`, tone: 'error' })
      } else if (result.outcome === 'success') {
        setNotice({ text: result.message, tone: 'success' })
        setUncertain(false)
        resetForm()
        const current = await listPantry()
        if (!active.current) return
        if (current.ok) {
          setPantry(current.pantry)
          setPantryError(null)
        } else {
          setPantryError(current.authExpired
            ? 'Entry registered. Please sign in again to reload pantry.'
            : 'Entry registered, but the pantry could not be reloaded.')
        }
      } else {
        setNotice({ text: result.message, tone: 'error' })
        setUncertain(true)
        const current = await listPantry()
        if (!active.current) return
        if (current.ok) {
          setPantry(current.pantry)
          setPantryError(null)
        } else {
          setPantryError(current.authExpired ? 'Current state is unknown. Please sign in again.' : 'Current state is unknown.')
        }
      }
    } finally {
      pending.current = false
      if (active.current) setBusy(false)
    }
  }

  const formDisabled = busy || productLoading || !!productError || products.length === 0

  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Pantry</h1>
          <p className="subtitle">Record received products and review registered quantities.</p>
        </div>
      </div>
      <Panel>
        <div className="panel-heading"><h2>Register pantry entry</h2></div>
        {productError && <Message tone="error">{productError}</Message>}
        {!productLoading && !productError && products.length === 0
          && <Message>Add a product before registering a pantry entry.</Message>}
        <form className="form" onSubmit={(event) => { event.preventDefault(); void submit() }}>
          <label className="field">
            <span>Pantry product</span>
            <select value={productId} onChange={(event) => setProductId(event.target.value)}>
              <option value="">Select a product</option>
              {products.map((product) => <option key={product.id} value={product.id}>
                {product.name} — {categoryLabel(product.category)} — {product.unit} — {product.id}
              </option>)}
            </select>
          </label>
          <Field label="Received quantity" inputMode="decimal" value={quantity}
            onChange={(event) => setQuantity(event.target.value)} />
          {uncertain && <Message tone="warning">
            Another submission may create an additional pantry entry; the previous outcome remains unknown.
          </Message>}
          <div className="form-actions">
            <Button type="submit" disabled={formDisabled}>Register entry</Button>
            <Button type="button" variant="secondary" disabled={busy} onClick={() => {
              resetForm()
              setNotice(null)
            }}>Cancel entry</Button>
          </div>
        </form>
        {notice && <Message tone={notice.tone}>{notice.text}</Message>}
      </Panel>
      <Panel>
        <div className="panel-heading"><h2>Registered totals</h2></div>
        {pantryLoading ? <Message>Loading pantry...</Message> : (
          <>
            {pantryError && <Message tone="error">{pantryError}</Message>}
            {pantry.length === 0 ? !pantryError && <EmptyState>No pantry entries yet.</EmptyState> : (
              <List>
                {pantry.map((item) => (
                  <ListItem key={item.id}>
                    <strong>{item.name}</strong>
                    <span>{categoryLabel(item.category)} — {item.unit}</span>
                    <span>{item.id}</span>
                    <span>Total received registered: {item.registeredTotal.replace('.', ',')} {item.unit}</span>
                  </ListItem>
                ))}
              </List>
            )}
          </>
        )}
      </Panel>
      <Panel>
        <div className="panel-heading"><h2>Entry history</h2></div>
        {pantryLoading ? <Message>Loading pantry history...</Message> : (
          <>
            {pantryError && <Message tone="error">Pantry history is unavailable.</Message>}
            {pantry.length === 0 ? !pantryError && <EmptyState>No pantry history yet.</EmptyState> : (
              <List>
                {pantry.flatMap((item) => item.entries.map((entry) => (
                  <ListItem key={entry.id}>
                    <strong>{item.name}</strong>
                    <span>{categoryLabel(item.category)} — {item.unit}</span>
                    <span>{item.id}</span>
                    <span>{entry.quantity.replace('.', ',')} {item.unit}</span>
                    <time dateTime={entry.recordedAt}>{new Date(entry.recordedAt).toLocaleString()}</time>
                    <span>{entry.id}</span>
                  </ListItem>
                )))}
              </List>
            )}
          </>
        )}
      </Panel>
    </>
  )
}
