import { useEffect, useRef, useState } from 'react'
import { adjustPantry, listPantry } from '../services/pantry'
import { categoryLabel } from '../types/product'
import type { PantryItem, PantryStatus } from '../types/pantry'
import { Button, EmptyState, Message } from '../components/Visual'
import { PhotoCredit, ProductThumb } from '../components/ProductThumb'
import { usePhotoSync } from '../components/usePhotoSync'

type Filter = 'all' | 'running_low' | 'out_of_stock'

const statusLabel: Record<PantryStatus, string> = {
  in_stock: 'In stock',
  running_low: 'Running low',
  out_of_stock: 'Out of stock',
}

const filters: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'running_low', label: 'Running low' },
  { value: 'out_of_stock', label: 'Out of stock' },
]

function formatDate(value: string) {
  const [year, month, day] = value.split('-')
  return `${day}/${month}/${year}`
}

export function PantryPage() {
  const [items, setItems] = useState<PantryItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filter, setFilter] = useState<Filter>('all')
  const [adjusting, setAdjusting] = useState<string | null>(null)
  const [adjustError, setAdjustError] = useState<{ id: string; text: string } | null>(null)
  const active = useRef(false)
  const pending = useRef(false)
  const initial = useRef<ReturnType<typeof listPantry> | null>(null)

  useEffect(() => {
    active.current = true
    if (!initial.current) initial.current = listPantry()
    void initial.current.then((result) => {
      if (!active.current) return
      if (result.ok) setItems(result.items)
      else setError(result.message)
      setLoading(false)
    })
    return () => { active.current = false }
  }, [])

  /** Feature 041: recarrega a despensa para mostrar as fotos novas, sem tocar em ajuste em andamento. */
  async function refreshPhotos() {
    const result = await listPantry()
    if (result.ok && active.current && !pending.current) setItems(result.items)
  }
  usePhotoSync(items.some((item) => item.photoPending === true), refreshPhotos)

  async function adjust(item: PantryItem, action: 'ran_out' | 'still_have') {
    if (pending.current) return
    pending.current = true
    setAdjusting(item.productId)
    setAdjustError(null)
    try {
      const result = await adjustPantry(item.productId, action)
      if (!active.current) return
      if (result.ok) {
        setItems((current) => current.map((entry) => (entry.productId === result.item.productId ? result.item : entry)))
      } else {
        setAdjustError({ id: item.productId, text: result.message })
      }
    } finally {
      pending.current = false
      if (active.current) setAdjusting(null)
    }
  }

  const lowCount = items.filter((item) => item.status === 'running_low').length
  const outCount = items.filter((item) => item.status === 'out_of_stock').length
  const visible = filter === 'all' ? items : items.filter((item) => item.status === filter)

  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Pantry</h1>
          <p className="subtitle">What you probably have at home, estimated from your purchases.</p>
        </div>
      </div>
      <Message>Estimated from your purchases. It can be wrong.</Message>
      {loading && <Message>Loading pantry...</Message>}
      {!loading && error && <Message tone="error">{error}</Message>}
      {!loading && !error && items.length === 0 && <EmptyState>No products yet. Register a purchase to see your pantry.</EmptyState>}
      {!loading && !error && items.length > 0 && (
        <>
          <div className="pantry-counters" aria-label="Pantry summary">
            <div className="pantry-counter"><strong>{items.length}</strong><span>Products</span></div>
            <div className="pantry-counter"><strong>{lowCount}</strong><span>Running low</span></div>
            <div className="pantry-counter"><strong>{outCount}</strong><span>Out of stock</span></div>
          </div>
          <div className="pantry-filters" role="group" aria-label="Filter by status">
            {filters.map((option) => (
              <Button key={option.value} type="button" variant={filter === option.value ? 'primary' : 'secondary'}
                aria-pressed={filter === option.value} onClick={() => setFilter(option.value)}>
                {option.label}
              </Button>
            ))}
          </div>
          <p className="pantry-showing" role="status">Showing {visible.length} of {items.length} products</p>
          {visible.length === 0 ? <EmptyState>No products in this status.</EmptyState> : (
            <ul className="pantry-list">
              {visible.map((item) => (
                <li key={item.productId} className="panel pantry-card has-thumb">
                  <ProductThumb category={item.category} photoUrl={item.photoUrl} />
                  <div className="pantry-card-head">
                    <strong>{item.name}</strong>
                    <span className={`pantry-status pantry-status--${item.status}`}>{statusLabel[item.status]}</span>
                  </div>
                  <span>{categoryLabel(item.category)} — {item.unit}</span>
                  <span>Last purchase {formatDate(item.lastPurchaseDate)}</span>
                  {item.adjusted && <span className="receipt-badge">Adjusted manually</span>}
                  {adjustError?.id === item.productId && <Message tone="error">{adjustError.text}</Message>}
                  <div className="pantry-actions">
                    <Button type="button" variant="secondary" disabled={adjusting !== null}
                      aria-label={`Ran out of ${item.name}`} onClick={() => void adjust(item, 'ran_out')}>Ran out</Button>
                    <Button type="button" variant="secondary" disabled={adjusting !== null}
                      aria-label={`Still have ${item.name}`} onClick={() => void adjust(item, 'still_have')}>Still have</Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <PhotoCredit visible={items.some((item) => Boolean(item.photoUrl))} />
        </>
      )}
    </>
  )
}
