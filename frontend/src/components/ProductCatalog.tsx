import { useEffect, useRef, useState } from 'react'
import { Button, EmptyState, Field, List, ListItem, Message, Panel, type MessageTone } from './Visual'
import { CategorySelect } from './CategorySelect'
import { createProduct, deleteProduct, listProducts, updateProduct } from '../services/product'
import { categoryLabel, isProductCategory, isProductUnit, productUnits, type Product } from '../types/product'

type Notice = { text: string; tone: MessageTone }
type Draft = { id: string; name: string; category: string; unit: string }
type ProductCatalogProps = {
  onProductsChange: (products: Product[]) => void
  onLoadStateChange?: (state: { loading: boolean; error: string | null }) => void
}

export function ProductCatalog({ onProductsChange, onLoadStateChange }: ProductCatalogProps) {
  const [products, setProducts] = useState<Product[]>([])
  const [name, setName] = useState('')
  const [category, setCategory] = useState('')
  const [unit, setUnit] = useState('')
  const [notice, setNotice] = useState<Notice | null>(null)
  const [editing, setEditing] = useState<Draft | null>(null)
  const [itemNotice, setItemNotice] = useState<(Notice & { id: string }) | null>(null)
  const [confirming, setConfirming] = useState<string | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(true)
  const pending = useRef(true)
  const initialRequest = useRef<ReturnType<typeof listProducts> | null>(null)

  useEffect(() => {
    let active = true
    if (!initialRequest.current) initialRequest.current = listProducts()
    void initialRequest.current.then((result) => {
      if (!active) return
      if (result.ok) {
        setProducts(result.products)
        onProductsChange(result.products)
        setLoadError(null)
      } else {
        setLoadError(result.message)
      }
      onLoadStateChange?.({ loading: false, error: result.ok ? null : result.message })
      pending.current = false
      setLoading(false)
      setBusy(false)
    })
    return () => { active = false }
  }, [onProductsChange, onLoadStateChange])

  function resetForm() {
    setName('')
    setCategory('')
    setUnit('')
  }

  async function submit() {
    if (pending.current) return
    const normalizedName = name.trim()
    if ([...normalizedName].length < 2 || [...normalizedName].length > 50) {
      setNotice({ text: 'Product name must contain 2 to 50 characters.', tone: 'error' })
      return
    }
    if (!isProductCategory(category)) {
      setNotice({ text: 'Select a product category.', tone: 'error' })
      return
    }
    if (!isProductUnit(unit)) {
      setNotice({ text: 'Select a product unit.', tone: 'error' })
      return
    }
    pending.current = true
    setBusy(true)
    setNotice(null)
    try {
      const result = await createProduct(normalizedName, category, unit)
      setNotice({ text: result.message, tone: result.outcome === 'success' ? 'success' : 'error' })
      if (result.outcome === 'success') {
        const updatedProducts = [...products, result.value]
        setProducts(updatedProducts)
        onProductsChange(updatedProducts)
        resetForm()
      } else if (result.outcome === 'unknown') {
        await refresh()
      }
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  async function refresh() {
    const current = await listProducts()
    if (current.ok) {
      setProducts(current.products)
      onProductsChange(current.products)
      setLoadError(null)
      onLoadStateChange?.({ loading: false, error: null })
    } else {
      const error = current.authExpired
        ? 'Current state is unknown. Please sign in again.'
        : 'Current state is unknown.'
      setLoadError(error)
      onLoadStateChange?.({ loading: false, error })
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
  const confirmDelete = (product: Product) => exclusive(async () => {
    const result = await deleteProduct(product.id)
    setConfirming(null)
    if (result.outcome === 'success') {
      const remaining = products.filter((item) => item.id !== product.id)
      setProducts(remaining)
      onProductsChange(remaining)
      setItemNotice(null)
      setNotice({ text: 'Product deleted.', tone: 'success' })
    } else if (result.outcome === 'rejected') {
      setItemNotice({ id: product.id, text: result.message, tone: 'error' })
    } else {
      setItemNotice(null)
      setNotice(result.outcome === 'missing'
        ? { text: 'This product no longer exists.', tone: 'error' }
        : { text: result.authExpired ? 'Outcome unknown. Please sign in again.' : 'Outcome unknown.', tone: 'error' })
      await refresh()
    }
  })

  function replace(product: Product) {
    const updated = products.map((item) => item.id === product.id ? product : item)
    setProducts(updated)
    onProductsChange(updated)
  }

  /** US1: corrigir nome, categoria e unidade, com as regras da criação. */
  const saveEdit = (draft: Draft) => exclusive(async () => {
    const name = draft.name.trim()
    if ([...name].length < 2 || [...name].length > 50) {
      setItemNotice({ id: draft.id, text: 'Product name must contain 2 to 50 characters.', tone: 'error' })
      return
    }
    if (!isProductCategory(draft.category)) {
      setItemNotice({ id: draft.id, text: 'Select a product category.', tone: 'error' })
      return
    }
    if (!isProductUnit(draft.unit)) {
      setItemNotice({ id: draft.id, text: 'Select a product unit.', tone: 'error' })
      return
    }
    const result = await updateProduct(draft.id, name, draft.category, draft.unit)
    if (result.outcome === 'success') {
      replace(result.value)
      setEditing(null)
      setItemNotice({ id: draft.id, text: 'Product updated.', tone: 'success' })
    } else if (result.outcome === 'rejected') {
      setItemNotice({ id: draft.id, text: result.message, tone: 'error' })
    } else {
      setEditing(null)
      setNotice(result.outcome === 'missing'
        ? { text: 'This product no longer exists.', tone: 'error' }
        : { text: result.authExpired ? 'Outcome unknown. Please sign in again.' : 'Outcome unknown.', tone: 'error' })
      setItemNotice(null)
      await refresh()
    }
  })

  return (
    <Panel id="products">
      <div className="panel-heading">
        <h2>Products</h2>
        <p className="subtitle">Your family's product catalog.</p>
      </div>
      <form className="form" onSubmit={(event) => { event.preventDefault(); void submit() }}>
        <Field label="Product name" value={name} onChange={(event) => setName(event.target.value)} />
        <CategorySelect label="Product category" value={category} onChange={setCategory} />
        <label className="field">
          <span>Product unit</span>
          <select value={unit} onChange={(event) => setUnit(event.target.value)}>
            <option value="">Select a unit</option>
            {productUnits.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        <div className="form-actions">
          <Button type="submit" disabled={busy}>Add product</Button>
          <Button type="button" variant="secondary" disabled={busy} onClick={resetForm}>Cancel product</Button>
        </div>
      </form>
      {loading ? <Message>Loading products...</Message> : (
        <>
          {loadError && <Message tone="error">{loadError}</Message>}
          {products.length === 0 ? !loadError && <EmptyState>No products yet.</EmptyState> : (
          <List>
            {products.map((product) => (
              <ListItem key={product.id} className="catalog-item">
                {editing?.id === product.id ? (
                  <form className="form" onSubmit={(event) => { event.preventDefault(); void saveEdit(editing) }}>
                    <Field label="Edit product name" value={editing.name}
                      onChange={(event) => setEditing({ ...editing, name: event.target.value })} />
                    <CategorySelect label="Edit product category" value={editing.category}
                      onChange={(category) => setEditing({ ...editing, category })} />
                    <label className="field">
                      <span>Edit product unit</span>
                      <select value={editing.unit} onChange={(event) => setEditing({ ...editing, unit: event.target.value })}>
                        {productUnits.map((item) => <option key={item} value={item}>{item}</option>)}
                      </select>
                    </label>
                    <div className="form-actions">
                      <Button type="submit" disabled={busy} aria-label="Save product changes">Save</Button>
                      <Button type="button" variant="secondary" disabled={busy} aria-label="Cancel product changes"
                        onClick={() => { setEditing(null); setItemNotice(null) }}>Cancel</Button>
                    </div>
                  </form>
                ) : (
                  <>
                    <strong>{product.name}</strong>
                    <span>{categoryLabel(product.category)} — {product.unit}</span>
                    {confirming === product.id ? (
                      <div className="delete-confirmation">
                        <span>Delete {product.name}?</span>
                        <div className="item-actions">
                          <Button type="button" variant="danger" disabled={busy} aria-label={`Confirm delete ${product.name} ${product.id}`}
                            onClick={() => void confirmDelete(product)}>Delete</Button>
                          <Button type="button" variant="secondary" disabled={busy} aria-label={`Keep ${product.name} ${product.id}`}
                            onClick={() => setConfirming(null)}>Keep</Button>
                        </div>
                      </div>
                    ) : (
                      <div className="item-actions">
                        <Button type="button" variant="secondary" disabled={busy} aria-label={`Edit ${product.name} ${product.id}`}
                          onClick={() => { setEditing({ ...product }); setItemNotice(null); setConfirming(null) }}>Edit</Button>
                        <Button type="button" variant="danger" disabled={busy} aria-label={`Delete ${product.name} ${product.id}`}
                          onClick={() => { setConfirming(product.id); setItemNotice(null) }}>Delete</Button>
                      </div>
                    )}
                  </>
                )}
                {itemNotice?.id === product.id && <Message tone={itemNotice.tone}>{itemNotice.text}</Message>}
              </ListItem>
            ))}
          </List>
          )}
        </>
      )}
      {notice && <Message tone={notice.tone}>{notice.text}</Message>}
    </Panel>
  )
}
