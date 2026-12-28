import { useRef, useState } from 'react'
import { Button, EmptyState, Field, LoadError, Message, Panel, type MessageTone } from './Visual'
import { CalendarDayDialog } from './CalendarDayDialog'
import { ProductCard } from './ProductCard'
import { Pagination } from './Pagination'
import { productLabel } from '../labels'
import { matchesQuery, usePagination } from '../pagination'
import { CategorySelect } from './CategorySelect'
import { createProduct, deleteProduct, listProducts, updateProduct } from '../services/product'
import { useI18n } from '../i18n/I18nContext'
import { useLanguageChange } from '../i18n/useLanguageChange'
import { categoryLabel, isProductCategory, isProductUnit, productUnits, unitLabel, type Product } from '../types/product'

type Notice = { text: string; tone: MessageTone }

/** "Nome, Categoria, unidade": identifica o produto sem ID (Feature 039). */
const productSummary = (product: Product) => productLabel(product).replaceAll(' — ', ', ')
type Draft = { id: string; name: string; category: string; unit: string }
type ProductCatalogProps = {
  /** Feature 038: o catálogo é carregado por quem renderiza a tela (Grill Q6). */
  products: Product[]
  loading: boolean
  loadError: string | null
  /** Sessão vencida: o erro não tem "Tentar de novo". */
  loadExpired?: boolean
  onProductsChange: (products: Product[]) => void
  onLoadStateChange?: (state: { loading: boolean; error: string | null; expired?: boolean }) => void
}

export function ProductCatalog({ products, loading, loadError, loadExpired = false, onProductsChange, onLoadStateChange }: ProductCatalogProps) {
  const { t } = useI18n()
  const [showForm, setShowForm] = useState(false)
  const [name, setName] = useState('')
  const [category, setCategory] = useState('')
  const [unit, setUnit] = useState('')
  const [notice, setNotice] = useState<Notice | null>(null)
  const [editing, setEditing] = useState<Draft | null>(null)
  const [itemNotice, setItemNotice] = useState<(Notice & { id: string }) | null>(null)
  const [confirming, setConfirming] = useState<string | null>(null)
  // O painel pertence à busca e à página em que foi aberto: mudar uma delas o fecha (Feature 042).
  const [openId, setOpenId] = useState<{ id: string; key: string } | null>(null)
  const [working, setBusy] = useState(false)
  const [query, setQuery] = useState('')
  const busy = working || loading
  const pending = useRef(false)

  // Troca de idioma: avisos em estado voltam no idioma antigo.
  useLanguageChange(() => {
    setNotice(null)
    setItemNotice(null)
  })

  function resetForm() {
    setName('')
    setCategory('')
    setUnit('')
  }

  async function submit() {
    if (pending.current || loading) return
    const normalizedName = name.trim()
    if ([...normalizedName].length < 2 || [...normalizedName].length > 50) {
      setNotice({ text: t('product.name_length'), tone: 'error' })
      return
    }
    if (!isProductCategory(category)) {
      setNotice({ text: t('product.select_category'), tone: 'error' })
      return
    }
    if (!isProductUnit(unit)) {
      setNotice({ text: t('product.select_unit'), tone: 'error' })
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
        ? t('app.state_unknown_sign_in')
        : t('app.state_unknown')
      onLoadStateChange?.({ loading: false, error, expired: current.authExpired === true })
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
      setOpenId(null)
      // O cartão saiu: o foco vai ao título da lista (042, FR-005).
      window.requestAnimationFrame(() => pagination.headingRef.current?.focus())
      const remaining = products.filter((item) => item.id !== product.id)
      onProductsChange(remaining)
      setItemNotice(null)
      setNotice({ text: t('product.deleted'), tone: 'success' })
    } else if (result.outcome === 'rejected') {
      setItemNotice({ id: product.id, text: result.message, tone: 'error' })
    } else {
      setItemNotice(null)
      setNotice(result.outcome === 'missing'
        ? { text: t('product.gone'), tone: 'error' }
        : { text: result.authExpired ? t('mutation.unknown_sign_in') : t('mutation.unknown'), tone: 'error' })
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
      setItemNotice({ id: draft.id, text: t('product.name_length'), tone: 'error' })
      return
    }
    if (!isProductCategory(draft.category)) {
      setItemNotice({ id: draft.id, text: t('product.select_category'), tone: 'error' })
      return
    }
    if (!isProductUnit(draft.unit)) {
      setItemNotice({ id: draft.id, text: t('product.select_unit'), tone: 'error' })
      return
    }
    const result = await updateProduct(draft.id, name, draft.category, draft.unit)
    if (result.outcome === 'success') {
      replace(result.value)
      setEditing(null)
      setItemNotice({ id: draft.id, text: t('product.updated'), tone: 'success' })
    } else if (result.outcome === 'rejected') {
      setItemNotice({ id: draft.id, text: result.message, tone: 'error' })
    } else {
      setEditing(null)
      setNotice(result.outcome === 'missing'
        ? { text: t('product.gone'), tone: 'error' }
        : { text: result.authExpired ? t('mutation.unknown_sign_in') : t('mutation.unknown'), tone: 'error' })
      setItemNotice(null)
      await refresh()
    }
  })

  const shown = products.filter((product) => matchesQuery(product.name, query))
  const pagination = usePagination<Product, HTMLHeadingElement>(shown, query)
  const searching = query.trim() !== ''
  const panelKey = `${query}|${pagination.page}`
  const openProduct = openId?.key === panelKey ? pagination.pageItems.find((product) => product.id === openId.id) ?? null : null
  // Mesmo padrão do usePagination: acerta o estado durante o render, sem efeito.
  if (openId && !openProduct) setOpenId(null)

  function openPanel(product: Product) {
    setEditing(null)
    setConfirming(null)
    setItemNotice(null)
    setOpenId({ id: product.id, key: panelKey })
  }

  function closePanel() {
    const id = openId?.id
    setOpenId(null)
    setEditing(null)
    setConfirming(null)
    setItemNotice(null)
    if (id) document.getElementById(`product-card-${id}`)?.focus()
  }

  function openForm() {
    setShowForm(true)
    window.setTimeout(() => document.getElementById('product-form')?.querySelector('input')?.focus(), 0)
  }

  return (
    <Panel id="products">
      <div className="panel-heading">
        <h2 tabIndex={-1} ref={pagination.headingRef}>{t('catalog.title')}</h2>
        <Button type="button" variant="secondary" aria-expanded={showForm} aria-controls="product-form"
          onClick={() => setShowForm((open) => !open)}>{t('catalog.add')}</Button>
      </div>
      {showForm && <form id="product-form" className="form" onSubmit={(event) => { event.preventDefault(); void submit() }}>
        <Field label={t('catalog.name')} value={name} onChange={(event) => setName(event.target.value)} />
        <CategorySelect label={t('catalog.category')} value={category} onChange={setCategory} />
        <label className="field">
          <span>{t('catalog.unit')}</span>
          <select value={unit} onChange={(event) => setUnit(event.target.value)}>
            <option value="">{t('catalog.select_unit')}</option>
            {productUnits.map((item) => <option key={item} value={item}>{unitLabel(item)}</option>)}
          </select>
        </label>
        <div className="form-actions">
          <Button type="submit" disabled={busy}>{t('catalog.create')}</Button>
          <Button type="button" variant="secondary" disabled={busy} onClick={() => { resetForm(); setShowForm(false) }}>{t('catalog.cancel_form')}</Button>
        </div>
      </form>}
      {loading ? <Message>{t('catalog.loading')}</Message> : (
        <>
          {loadError && <LoadError message={loadError} busy={busy} canRetry={!loadExpired} onRetry={() => void exclusive(refresh)} />}
          {products.length > 0 && <Field label={t('catalog.search')} type="search" value={query} onChange={(event) => setQuery(event.target.value)} />}
          {products.length === 0 ? !loadError && <EmptyState action={<Button type="button" onClick={openForm}>{t('empty.register_product')}</Button>}>{t('catalog.empty')}</EmptyState> : shown.length === 0 ? <EmptyState>{t('catalog.no_match')}</EmptyState> : (
          <>
            <ul className="product-grid">
              {pagination.pageItems.map((product) => (
                <li key={product.id}>
                  <ProductCard id={`product-card-${product.id}`} name={product.name} category={product.category}
                    label={productSummary(product)} expanded={openProduct?.id === product.id}
                    onSelect={() => openProduct?.id === product.id ? closePanel() : openPanel(product)} />
                </li>
              ))}
            </ul>
            {openProduct && (
              <CalendarDayDialog key={openProduct.id} title={openProduct.name} compact={editing?.id !== openProduct.id} expanded={editing?.id === openProduct.id} onClose={closePanel}>
                <span>{categoryLabel(openProduct.category)} — {unitLabel(openProduct.unit)}</span>
                {editing?.id === openProduct.id ? (
                  <form className="form" onSubmit={(event) => { event.preventDefault(); void saveEdit(editing) }}>
                    <Field label={t('catalog.edit_name')} value={editing.name}
                      onChange={(event) => setEditing({ ...editing, name: event.target.value })} />
                    <CategorySelect label={t('catalog.edit_category')} value={editing.category}
                      onChange={(category) => setEditing({ ...editing, category })} />
                    <label className="field">
                      <span>{t('catalog.edit_unit')}</span>
                      <select value={editing.unit} onChange={(event) => setEditing({ ...editing, unit: event.target.value })}>
                        {productUnits.map((item) => <option key={item} value={item}>{unitLabel(item)}</option>)}
                      </select>
                    </label>
                    <div className="form-actions">
                      <Button type="submit" disabled={busy} aria-label={t('catalog.save_changes')}>{t('catalog.save')}</Button>
                      <Button type="button" variant="secondary" disabled={busy} aria-label={t('catalog.cancel_changes')}
                        onClick={() => { setEditing(null); setItemNotice(null) }}>{t('catalog.cancel')}</Button>
                    </div>
                  </form>
                ) : confirming === openProduct.id ? (
                  <div className="delete-confirmation">
                    <span>{t('catalog.delete_question', { name: openProduct.name })}</span>
                    <div className="item-actions">
                      <Button type="button" variant="danger" disabled={busy} aria-label={t('catalog.confirm_delete', { summary: productSummary(openProduct) })}
                        onClick={() => void confirmDelete(openProduct)}>{t('catalog.delete')}</Button>
                      <Button type="button" variant="secondary" disabled={busy} aria-label={t('catalog.keep_aria', { summary: productSummary(openProduct) })}
                        onClick={() => setConfirming(null)}>{t('catalog.keep')}</Button>
                    </div>
                  </div>
                ) : (
                  <div className="item-actions">
                    <Button type="button" variant="secondary" disabled={busy} aria-label={t('catalog.edit_aria', { summary: productSummary(openProduct) })}
                      onClick={() => { setEditing({ ...openProduct }); setItemNotice(null); setConfirming(null) }}>{t('catalog.edit')}</Button>
                    <Button type="button" variant="danger" disabled={busy} aria-label={t('catalog.delete_aria', { summary: productSummary(openProduct) })}
                      onClick={() => { setConfirming(openProduct.id); setItemNotice(null) }}>{t('catalog.delete')}</Button>
                  </div>
                )}
                {itemNotice?.id === openProduct.id && <Message tone={itemNotice.tone}>{itemNotice.text}</Message>}
              </CalendarDayDialog>
            )}
          </>
          )}
          {products.length > 0 && <Pagination pagination={pagination} showTotal={searching} />}
        </>
      )}
      {notice && <Message tone={notice.tone}>{notice.text}</Message>}
    </Panel>
  )
}
