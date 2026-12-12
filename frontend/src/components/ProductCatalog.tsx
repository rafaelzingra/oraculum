import { useEffect, useRef, useState } from 'react'
import { Button, EmptyState, Field, List, ListItem, Message, Panel, type MessageTone } from './Visual'
import { CategorySelect } from './CategorySelect'
import { createProduct, listProducts } from '../services/product'
import { categoryLabel, isProductCategory, isProductUnit, productUnits, type Product } from '../types/product'

type Notice = { text: string; tone: MessageTone }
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
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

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
              <ListItem key={product.id}>
                <strong>{product.name}</strong>
                <span>{categoryLabel(product.category)} — {product.unit}</span>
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
