import { useEffect, useRef, useState } from 'react'
import { adjustPantry, listPantry, removeFromPantry, undoPantryRemoval } from '../services/pantry'
import { categoryLabel } from '../types/product'
import type { PantryItem, PantryStatus } from '../types/pantry'
import { Button, EmptyState, Field, Message } from '../components/Visual'
import { Pagination } from '../components/Pagination'
import { PhotoCredit, ProductThumb } from '../components/ProductThumb'
import { usePhotoSync } from '../components/usePhotoSync'
import { matchesQuery, usePagination } from '../pagination'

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
  const [query, setQuery] = useState('')
  const [adjusting, setAdjusting] = useState<string | null>(null)
  const [adjustError, setAdjustError] = useState<{ id: string; text: string } | null>(null)
  // O menu pertence à página em que foi aberto: trocar de página, filtro ou busca o fecha (039 com 040).
  const [openMenu, setOpenMenu] = useState<{ id: string; key: string } | null>(null)
  const [removed, setRemoved] = useState<{ id: string; name: string } | null>(null)
  const [removalError, setRemovalError] = useState<{ id: string | null; text: string } | null>(null)
  const active = useRef(false)
  const pending = useRef(false)
  // Sobe ao começar e ao terminar cada remover, desfazer ou ajustar: uma recarga de fotos enviada antes ou durante não sobrescreve a lista (041 com 040).
  const version = useRef(0)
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
    const sent = version.current
    const result = await listPantry()
    if (result.ok && active.current && !pending.current && version.current === sent) setItems(result.items)
  }
  usePhotoSync(items.some((item) => item.photoPending === true), refreshPhotos)

  useEffect(() => {
    if (!removed) return undefined
    const timer = window.setTimeout(() => setRemoved(null), 8000)
    return () => window.clearTimeout(timer)
  }, [removed])

  async function remove(item: PantryItem) {
    if (pending.current) return
    pending.current = true
    version.current += 1
    setOpenMenu(null)
    setAdjusting(item.productId)
    setAdjustError(null)
    setRemovalError(null)
    setRemoved(null)
    try {
      const result = await removeFromPantry(item.productId)
      if (!active.current) return
      if (result.ok) {
        setItems((current) => current.filter((entry) => entry.productId !== item.productId))
        setRemoved({ id: item.productId, name: item.name })
      } else {
        setRemovalError({ id: item.productId, text: result.message })
      }
    } finally {
      pending.current = false
      version.current += 1
      if (active.current) setAdjusting(null)
    }
  }

  async function undo(entry: { id: string; name: string }) {
    if (pending.current) return
    pending.current = true
    version.current += 1
    setAdjusting(entry.id)
    setRemovalError(null)
    try {
      const result = await undoPantryRemoval(entry.id)
      if (!active.current) return
      if (!result.ok) {
        setRemovalError({ id: null, text: result.message })
        return
      }
      setRemoved(null)
      const list = await listPantry()
      if (!active.current) return
      if (list.ok) setItems(list.items)
      else setRemovalError({ id: null, text: list.message })
    } finally {
      pending.current = false
      version.current += 1
      if (active.current) setAdjusting(null)
    }
  }

  async function adjust(item: PantryItem, action: 'ran_out' | 'still_have') {
    if (pending.current) return
    pending.current = true
    version.current += 1
    setAdjusting(item.productId)
    setAdjustError(null)
    setRemovalError(null)
    setRemoved(null)
    setOpenMenu(null)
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
      version.current += 1
      if (active.current) setAdjusting(null)
    }
  }

  const lowCount = items.filter((item) => item.status === 'running_low').length
  const outCount = items.filter((item) => item.status === 'out_of_stock').length
  const visible = items.filter((item) => (filter === 'all' || item.status === filter) && matchesQuery(item.name, query))
  const searching = query.trim() !== ''
  const pagination = usePagination<PantryItem, HTMLHeadingElement>(visible, `${filter}|${query}`)
  const menuKey = `${filter}|${query}|${pagination.page}`
  // Mesmo padrão do usePagination: acerta o estado durante o render, sem efeito.
  if (openMenu && openMenu.key !== menuKey) setOpenMenu(null)
  const openMenuId = openMenu?.key === menuKey ? openMenu.id : null

  return (
    <>
      <div className="page-heading">
        <div>
          <h1 tabIndex={-1} ref={pagination.headingRef}>Pantry</h1>
          <p className="subtitle">What you probably have at home, estimated from your purchases.</p>
        </div>
      </div>
      <Message>Estimated from your purchases. It can be wrong.</Message>
      {loading && <Message>Loading pantry...</Message>}
      {!loading && error && <Message tone="error">{error}</Message>}
      {removed && (
        <div className="pantry-removed" role="status">
          <span>Removed {removed.name}</span>
          <Button type="button" variant="secondary" disabled={adjusting !== null} onClick={() => void undo(removed)}>Undo</Button>
        </div>
      )}
      {removalError?.id === null && <Message tone="error">{removalError.text}</Message>}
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
          <Field label="Search pantry" type="search" value={query} onChange={(event) => setQuery(event.target.value)} />
          <p className="pantry-showing" role="status">Showing {visible.length} of {items.length} products</p>
          {visible.length === 0 ? <EmptyState>{searching ? 'No items match.' : 'No products in this status.'}</EmptyState> : (
            <ul className="pantry-list">
              {pagination.pageItems.map((item) => (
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
                  {removalError?.id === item.productId && <Message tone="error">{removalError.text}</Message>}
                  <div className="pantry-actions">
                    <Button type="button" variant="secondary" disabled={adjusting !== null}
                      aria-label={`Ran out of ${item.name}`} onClick={() => void adjust(item, 'ran_out')}>Ran out</Button>
                    <Button type="button" variant="secondary" disabled={adjusting !== null}
                      aria-label={`Still have ${item.name}`} onClick={() => void adjust(item, 'still_have')}>Still have</Button>
                    <Button type="button" variant="secondary" id={`pantry-more-${item.productId}`}
                      aria-label={`More actions for ${item.name}`} aria-expanded={openMenuId === item.productId}
                      aria-controls={`pantry-menu-${item.productId}`}
                      onClick={() => setOpenMenu(openMenuId === item.productId ? null : { id: item.productId, key: menuKey })}
                      onKeyDown={(event) => { if (event.key === 'Escape') setOpenMenu(null) }}>More</Button>
                  </div>
                  <div id={`pantry-menu-${item.productId}`}
                    className={`pantry-menu${openMenuId === item.productId ? ' pantry-menu--open' : ''}`}
                    onKeyDown={(event) => {
                      if (event.key !== 'Escape') return
                      setOpenMenu(null)
                      document.getElementById(`pantry-more-${item.productId}`)?.focus()
                    }}>
                    <Button type="button" variant="secondary" disabled={adjusting !== null}
                      aria-label={`Remove ${item.name} from pantry`} onClick={() => void remove(item)}>Remove</Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <Pagination pagination={pagination} showTotal={searching || filter !== 'all'} />
          <PhotoCredit visible={items.some((item) => Boolean(item.photoUrl))} />
        </>
      )}
    </>
  )
}
