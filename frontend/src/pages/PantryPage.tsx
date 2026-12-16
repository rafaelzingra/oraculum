import { useEffect, useRef, useState } from 'react'
import { adjustPantry, listPantry, removeFromPantry, undoPantryRemoval } from '../services/pantry'
import { categoryLabel } from '../types/product'
import type { PantryItem, PantryStatus } from '../types/pantry'
import { Button, EmptyState, Field, Message } from '../components/Visual'
import { Pagination } from '../components/Pagination'
import { PhotoCredit } from '../components/ProductThumb'
import { ProductActions } from '../components/ProductActions'
import { ProductCard } from '../components/ProductCard'
import { usePhotoSync } from '../components/usePhotoSync'
import { matchesQuery, usePagination } from '../pagination'
import { useI18n } from '../i18n/I18nContext'
import { useLanguageChange } from '../i18n/useLanguageChange'
import { formatDate } from '../i18n/format'
import type { TranslationKey } from '../i18n/translate'

type Filter = 'all' | 'running_low' | 'out_of_stock'

const statusLabel: Record<PantryStatus, TranslationKey> = {
  in_stock: 'pantry.in_stock',
  running_low: 'pantry.running_low',
  out_of_stock: 'pantry.out_of_stock',
}

const filters: { value: Filter; label: TranslationKey }[] = [
  { value: 'all', label: 'pantry.all' },
  { value: 'running_low', label: 'pantry.running_low' },
  { value: 'out_of_stock', label: 'pantry.out_of_stock' },
]

export function PantryPage() {
  const { t } = useI18n()
  const [items, setItems] = useState<PantryItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filter, setFilter] = useState<Filter>('all')
  const [query, setQuery] = useState('')
  const [adjusting, setAdjusting] = useState<string | null>(null)
  const [adjustError, setAdjustError] = useState<{ id: string; text: string } | null>(null)
  // O painel pertence à página em que foi aberto: trocar de página, filtro ou busca o fecha (039 com 040, 042).
  const [openId, setOpenId] = useState<{ id: string; key: string } | null>(null)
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

  // Troca de idioma: avisos em estado voltam no idioma antigo; limpa e relê só a carga que falhou.
  useLanguageChange(() => {
    setAdjustError(null)
    setRemovalError(null)
    if (!error) return
    setError(null)
    setLoading(true)
    void listPantry().then((result) => {
      if (!active.current) return
      if (result.ok) setItems(result.items)
      else setError(result.message)
      setLoading(false)
    })
  })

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
    setAdjusting(item.productId)
    setAdjustError(null)
    setRemovalError(null)
    setRemoved(null)
    try {
      const result = await removeFromPantry(item.productId)
      if (!active.current) return
      if (result.ok) {
        setItems((current) => current.filter((entry) => entry.productId !== item.productId))
        setOpenId(null)
        setRemoved({ id: item.productId, name: item.name })
        // O cartão saiu: o foco vai ao título da lista (042, FR-005).
        window.requestAnimationFrame(() => pagination.headingRef.current?.focus())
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
  const panelKey = `${filter}|${query}|${pagination.page}`
  const openItem = openId?.key === panelKey ? pagination.pageItems.find((item) => item.productId === openId.id) ?? null : null
  // Mesmo padrão do usePagination: acerta o estado durante o render, sem efeito.
  if (openId && !openItem) setOpenId(null)

  function closePanel() {
    const id = openId?.id
    setOpenId(null)
    if (id) document.getElementById(`pantry-card-${id}`)?.focus()
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <h1 tabIndex={-1} ref={pagination.headingRef}>{t('pantry.title')}</h1>
          <p className="subtitle">{t('pantry.subtitle')}</p>
        </div>
      </div>
      <Message>{t('pantry.estimated')}</Message>
      {loading && <Message>{t('pantry.loading')}</Message>}
      {!loading && error && <Message tone="error">{error}</Message>}
      {removed && (
        <div className="pantry-removed" role="status">
          <span>{t('pantry.removed', { name: removed.name })}</span>
          <Button type="button" variant="secondary" disabled={adjusting !== null} onClick={() => void undo(removed)}>{t('pantry.undo')}</Button>
        </div>
      )}
      {removalError?.id === null && <Message tone="error">{removalError.text}</Message>}
      {!loading && !error && items.length === 0 && <EmptyState>{t('pantry.empty')}</EmptyState>}
      {!loading && !error && items.length > 0 && (
        <>
          <div className="pantry-counters" aria-label={t('pantry.summary')}>
            <div className="pantry-counter"><strong>{items.length}</strong><span>{t('pantry.products')}</span></div>
            <div className="pantry-counter"><strong>{lowCount}</strong><span>{t('pantry.running_low')}</span></div>
            <div className="pantry-counter"><strong>{outCount}</strong><span>{t('pantry.out_of_stock')}</span></div>
          </div>
          <div className="pantry-filters" role="group" aria-label={t('pantry.filter')}>
            {filters.map((option) => (
              <Button key={option.value} type="button" variant={filter === option.value ? 'primary' : 'secondary'}
                aria-pressed={filter === option.value} onClick={() => setFilter(option.value)}>
                {t(option.label)}
              </Button>
            ))}
          </div>
          <Field label={t('pantry.search')} type="search" value={query} onChange={(event) => setQuery(event.target.value)} />
          <p className="pantry-showing" role="status">{t('pantry.showing', { shown: visible.length, total: items.length })}</p>
          {visible.length === 0 ? <EmptyState>{searching ? t('pantry.no_match') : t('pantry.no_status')}</EmptyState> : (
            <>
              <ul className="product-grid">
                {pagination.pageItems.map((item) => (
                  <li key={item.productId}>
                    <ProductCard id={`pantry-card-${item.productId}`} name={item.name} category={item.category} photoUrl={item.photoUrl}
                      label={`${item.name}, ${t(statusLabel[item.status])}`} expanded={openItem?.productId === item.productId} controls="pantry-actions"
                      badge={<span className={`pantry-status pantry-status--${item.status}`}>{t(statusLabel[item.status])}</span>}
                      onSelect={() => openItem?.productId === item.productId ? closePanel() : setOpenId({ id: item.productId, key: panelKey })} />
                  </li>
                ))}
              </ul>
              {openItem && (
                <ProductActions key={openItem.productId} id="pantry-actions" name={openItem.name} onClose={closePanel}>
                  <span>{categoryLabel(openItem.category)} — {openItem.unit}</span>
                  <span>{t('pantry.last_purchase', { date: formatDate(openItem.lastPurchaseDate) })}</span>
                  {openItem.adjusted && <span className="receipt-badge">{t('pantry.adjusted')}</span>}
                  {adjustError?.id === openItem.productId && <Message tone="error">{adjustError.text}</Message>}
                  {removalError?.id === openItem.productId && <Message tone="error">{removalError.text}</Message>}
                  <div className="pantry-actions">
                    <Button type="button" variant="secondary" disabled={adjusting !== null}
                      aria-label={t('pantry.ran_out_aria', { name: openItem.name })} onClick={() => void adjust(openItem, 'ran_out')}>{t('pantry.ran_out')}</Button>
                    <Button type="button" variant="secondary" disabled={adjusting !== null}
                      aria-label={t('pantry.still_have_aria', { name: openItem.name })} onClick={() => void adjust(openItem, 'still_have')}>{t('pantry.still_have')}</Button>
                    <Button type="button" variant="secondary" disabled={adjusting !== null}
                      aria-label={t('pantry.remove_aria', { name: openItem.name })} onClick={() => void remove(openItem)}>{t('pantry.remove')}</Button>
                  </div>
                </ProductActions>
              )}
            </>
          )}
          <Pagination pagination={pagination} showTotal={searching || filter !== 'all'} />
          <PhotoCredit visible={items.some((item) => Boolean(item.photoUrl))} />
        </>
      )}
    </>
  )
}
