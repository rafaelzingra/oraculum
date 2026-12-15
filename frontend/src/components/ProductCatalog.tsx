import { useRef, useState } from 'react'
import { Button, EmptyState, Field, List, ListItem, Message, Panel, type MessageTone } from './Visual'
import { Pagination } from './Pagination'
import { productLabel } from '../labels'
import { matchesQuery, usePagination } from '../pagination'
import { CategorySelect } from './CategorySelect'
import { PhotoCredit, ProductThumb } from './ProductThumb'
import { ProductPhotoDialog } from './ProductPhotoDialog'
import { usePhotoSync } from './usePhotoSync'
import { createProduct, deleteProduct, listProducts, updateProduct } from '../services/product'
import { categoryLabel, isProductCategory, isProductUnit, productUnits, type Product } from '../types/product'

type Notice = { text: string; tone: MessageTone }

/** "Nome, Categoria, unidade": identifica o produto sem ID (Feature 039). */
const productSummary = (product: Product) => productLabel(product).replaceAll(' — ', ', ')
type Draft = { id: string; name: string; category: string; unit: string }
type ProductCatalogProps = {
  /** Feature 038: o catálogo é carregado por quem renderiza a tela (Grill Q6). */
  products: Product[]
  loading: boolean
  loadError: string | null
  onProductsChange: (products: Product[]) => void
  onLoadStateChange?: (state: { loading: boolean; error: string | null }) => void
}

export function ProductCatalog({ products, loading, loadError, onProductsChange, onLoadStateChange }: ProductCatalogProps) {
  const [showForm, setShowForm] = useState(false)
  const [name, setName] = useState('')
  const [category, setCategory] = useState('')
  const [unit, setUnit] = useState('')
  const [notice, setNotice] = useState<Notice | null>(null)
  const [editing, setEditing] = useState<Draft | null>(null)
  const [itemNotice, setItemNotice] = useState<(Notice & { id: string }) | null>(null)
  const [confirming, setConfirming] = useState<string | null>(null)
  const [photoFor, setPhotoFor] = useState<string | null>(null)
  const [working, setBusy] = useState(false)
  const [query, setQuery] = useState('')
  const busy = working || loading
  const pending = useRef(false)

  function resetForm() {
    setName('')
    setCategory('')
    setUnit('')
  }

  async function submit() {
    if (pending.current || loading) return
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
        onProductsChange(updatedProducts)
        resetForm()
        setShowForm(false)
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
      onProductsChange(current.products)
      onLoadStateChange?.({ loading: false, error: null })
    } else {
      const error = current.authExpired
        ? 'Current state is unknown. Please sign in again.'
        : 'Current state is unknown.'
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

  // Feature 041: busca as fotos pendentes em lotes e recarrega o catálogo a cada lote.
  usePhotoSync(products.some((product) => product.photoPending === true), refresh)

  const shown = products.filter((product) => matchesQuery(product.name, query))
  const pagination = usePagination<Product, HTMLHeadingElement>(shown, query)
  const searching = query.trim() !== ''

  return (
    <Panel id="products">
      <div className="panel-heading">
        <h2 tabIndex={-1} ref={pagination.headingRef}>Products</h2>
        <p className="subtitle">Your family's product catalog.</p>
        <Button type="button" variant="secondary" aria-expanded={showForm} aria-controls="product-form"
          onClick={() => setShowForm((open) => !open)}>Add product</Button>
      </div>
      {showForm && <form id="product-form" className="form" onSubmit={(event) => { event.preventDefault(); void submit() }}>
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
          <Button type="submit" disabled={busy}>Create product</Button>
          <Button type="button" variant="secondary" disabled={busy} onClick={() => { resetForm(); setShowForm(false) }}>Cancel product</Button>
        </div>
      </form>}
      {loading ? <Message>Loading products...</Message> : (
        <>
          {loadError && <Message tone="error">{loadError}</Message>}
          {products.length > 0 && <Field label="Search products" type="search" value={query} onChange={(event) => setQuery(event.target.value)} />}
          {products.length === 0 ? !loadError && <EmptyState>No products yet.</EmptyState> : shown.length === 0 ? <EmptyState>No items match.</EmptyState> : (
          <List>
            {pagination.pageItems.map((product) => (
              <ListItem key={product.id} className={`catalog-item${editing?.id === product.id ? '' : ' has-thumb'}`}>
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
                    <ProductThumb category={product.category} photoUrl={product.photoUrl} />
                    <strong>{product.name}</strong>
                    <span>{categoryLabel(product.category)} — {product.unit}</span>
                    {confirming === product.id ? (
                      <div className="delete-confirmation">
                        <span>Delete {product.name}?</span>
                        <div className="item-actions">
                          <Button type="button" variant="danger" disabled={busy} aria-label={`Confirm delete ${productSummary(product)}`}
                            onClick={() => void confirmDelete(product)}>Delete</Button>
                          <Button type="button" variant="secondary" disabled={busy} aria-label={`Keep ${productSummary(product)}`}
                            onClick={() => setConfirming(null)}>Keep</Button>
                        </div>
                      </div>
                    ) : (
                      <div className="item-actions">
                        <Button type="button" variant="secondary" disabled={busy} aria-label={`Edit ${productSummary(product)}`}
                          onClick={() => { setEditing({ ...product }); setItemNotice(null); setConfirming(null) }}>Edit</Button>
                        <Button type="button" variant="secondary" disabled={busy} aria-label={`Photo ${productSummary(product)}`}
                          onClick={() => { setPhotoFor(product.id); setItemNotice(null) }}>Photo</Button>
                        <Button type="button" variant="danger" disabled={busy} aria-label={`Delete ${productSummary(product)}`}
                          onClick={() => { setConfirming(product.id); setItemNotice(null) }}>Delete</Button>
                      </div>
                    )}
                  </>
                )}
                {photoFor === product.id && (
                  <ProductPhotoDialog product={product} onChange={replace} onClose={() => setPhotoFor(null)} />
                )}
                {itemNotice?.id === product.id && <Message tone={itemNotice.tone}>{itemNotice.text}</Message>}
              </ListItem>
            ))}
          </List>
          )}
          {products.length > 0 && <Pagination pagination={pagination} showTotal={searching} />}
        </>
      )}
      <PhotoCredit visible={products.some((product) => Boolean(product.photoUrl))} />
      {notice && <Message tone={notice.tone}>{notice.text}</Message>}
    </Panel>
  )
}
