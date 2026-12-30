import { useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { useI18n } from '../i18n/I18nContext'
import { unitLabel } from '../types/product'
import { indexFor, searchProducts, type SearchOption } from '../utils/productSearch'
import { canQuickAdd } from '../utils/quickProduct'

type ProductSearchBoxProps = {
  label: string
  options: SearchOption[]
  value: string
  /** Devolver `false` (ou rejeitar com `false`) mantém o texto digitado na caixa (falha ao adicionar). */
  onSelect: (option: SearchOption) => void | boolean | Promise<void | boolean>
  onClear?: () => void
  clearOnSelect?: boolean
  disabled?: boolean
  invalid?: boolean
  /** Nome acessível quando o rótulo visível é curto (Feature 080); deve conter o texto visível. */
  ariaLabel?: string
  /** Mensagem do campo (compra manual, 078): liga `aria-invalid` e `aria-describedby`. */
  error?: string
  errorAlert?: boolean
  noResultAction?: ReactNode
  /** Ação fixa logo abaixo da caixa, antes dos resultados (cupom: cadastrar produto); fica no lugar quando a lista abre ou fecha. */
  extraAction?: ReactNode
  /**
   * Feature 088: opção "Adicionar «nome»" depois dos resultados, para criar o produto pelo nome digitado.
   * `onCreate` devolve `true` quando deu certo (a caixa limpa como numa escolha) ou o texto do erro (a caixa o mostra e mantém o nome).
   */
  createOption?: { onCreate: (name: string) => Promise<true | string>; disabled?: boolean; describedBy?: string }
}

/** Caixa de busca de produto (Feature 075): substitui os menus de produto; busca local no navegador. */
export function ProductSearchBox({
  label, options, value, onSelect, onClear, clearOnSelect = false, disabled = false, invalid = false, ariaLabel, error, errorAlert = false, noResultAction, extraAction, createOption,
}: ProductSearchBoxProps) {
  const { t } = useI18n()
  const id = useId()
  const listId = `${id}-list`
  const input = useRef<HTMLInputElement>(null)
  const [typed, setTyped] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  // Escolha feita por fora (ex.: produto criado na linha do cupom): o texto digitado deixa de valer.
  const [seenValue, setSeenValue] = useState(value)
  if (seenValue !== value) {
    setSeenValue(value)
    if (value !== '') setTyped(null)
  }
  const selectedName = options.find((option) => option.value === value)?.name ?? ''
  const text = typed ?? selectedName
  const showing = open && typed !== null && typed.trim() !== ''
  const { results, hasMore } = useMemo(
    () => showing ? searchProducts(indexFor(options), typed ?? '') : { results: [], hasMore: false },
    [showing, options, typed],
  )
  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState<string | null>(null)
  const canCreate = showing && createOption !== undefined && canQuickAdd(typed ?? '', options)
  const total = results.length + (canCreate ? 1 : 0)
  const safeActive = Math.min(active, Math.max(total - 1, 0))
  const optionId = (position: number) => `${id}-option-${position}`

  async function choose(option: SearchOption) {
    setOpen(false)
    const outcome = await onSelect(option)
    if (outcome === false) {
      setOpen(false)
      return
    }
    setTyped(clearOnSelect ? '' : null)
    if (clearOnSelect) input.current?.focus()
  }

  async function create() {
    if (!createOption || creating || createOption.disabled) return
    const name = (typed ?? '').trim()
    setCreating(true)
    setCreateError(null)
    try {
      const outcome = await createOption.onCreate(name)
      if (outcome === true) {
        setOpen(false)
        setTyped(clearOnSelect ? '' : null)
        if (clearOnSelect) input.current?.focus()
      } else {
        setCreateError(outcome)
      }
    } finally {
      setCreating(false)
    }
  }

  function activate(position: number) {
    if (position < results.length) void choose(results[position])
    else void create()
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (total === 0) return
      event.preventDefault()
      const step = event.key === 'ArrowDown' ? 1 : total - 1
      setActive((safeActive + step) % total)
    } else if (event.key === 'Enter' && showing) {
      event.preventDefault()
      if (safeActive < total) activate(safeActive)
    } else if (event.key === 'Escape' && showing) {
      event.preventDefault()
      setOpen(false)
    }
  }

  const tagText = (option: SearchOption) => option.tag === 'in_list' ? t('product_search.in_list')
    : option.tag === 'in_list_done' ? t('product_search.in_list_done')
      : option.tag === 'new' ? t('product_search.new') : ''
  const createLabel = creating ? t('product_search.quick_adding') : t('product_search.quick_add', { name: (typed ?? '').trim() })
  const status = !showing ? '' : results.length === 0 ? t('product_search.none')
    : results.length === 1 && !hasMore ? t('product_search.results_one') : t('product_search.results', { count: results.length })

  return (
    <div className="product-search"
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false) }}>
      <label className="field"><span>{label}</span>
        <input ref={input} type="text" role="combobox" autoComplete="off" value={text} disabled={disabled}
          placeholder={t('product_search.placeholder')} aria-invalid={invalid || error !== undefined || undefined} aria-label={ariaLabel} aria-describedby={error ? `${id}-error` : undefined}
          aria-expanded={showing} aria-controls={listId} aria-autocomplete="list"
          aria-activedescendant={showing && total > 0 ? optionId(safeActive) : undefined}
          onFocus={(event) => { event.currentTarget.scrollIntoView({ block: 'nearest' }); if (typed !== null) setOpen(true) }}
          onChange={(event) => {
            if (value !== '') onClear?.()
            setTyped(event.target.value)
            setCreateError(null)
            setOpen(true)
            setActive(0)
          }}
          onKeyDown={onKeyDown} />
      </label>
      {error && <span className="field-error" id={`${id}-error`} role={errorAlert ? 'alert' : undefined}>{error}</span>}
      {extraAction && (
        <div className="product-search__extra" onMouseDown={(event) => event.preventDefault()} onClick={() => setOpen(false)}>
          {extraAction}
        </div>
      )}
      <span className="visually-hidden" role="status">{status}</span>
      {createError && (
        <div className="product-search__retry">
          <span className="field-error" role="alert">{createError}</span>
          <button type="button" className="button button--secondary" disabled={creating || createOption?.disabled} onClick={() => void create()}>{t('product_search.retry')}</button>
        </div>
      )}
      {showing && total > 0 && (
        <ul className="product-search__list" role="listbox" id={listId}>
          {results.map((option, position) => (
            <li key={option.value} id={optionId(position)} role="option" aria-selected={position === safeActive}
              className={`product-search__option${position === safeActive ? ' is-active' : ''}`}
              onMouseDown={(event) => event.preventDefault()} onClick={() => void choose(option)}>
              <span className="product-search__name">{option.name}</span>
              {(option.category || option.unit) && (
                <span className="product-search__meta">{[option.category, option.unit && unitLabel(option.unit)].filter(Boolean).join(' — ')}</span>
              )}
              {option.tag && <span className="product-search__tag">{tagText(option)}</span>}
            </li>
          ))}
          {hasMore && <li className="product-search__more" aria-hidden="true">{t('product_search.more')}</li>}
          {canCreate && (
            <li id={optionId(results.length)} role="option" aria-selected={results.length === safeActive}
              aria-disabled={createOption?.disabled || creating || undefined} aria-describedby={createOption?.describedBy}
              className={`product-search__option product-search__create${results.length === safeActive ? ' is-active' : ''}${createOption?.disabled ? ' is-disabled' : ''}`}
              onMouseDown={(event) => event.preventDefault()} onClick={() => void create()}>
              <span className="product-search__name">{createLabel}</span>
            </li>
          )}
        </ul>
      )}
      {showing && results.length === 0 && (
        <div className="product-search__none" onMouseDown={(event) => event.preventDefault()}>
          <span aria-hidden="true">{t('product_search.none')}</span>
          {noResultAction}
        </div>
      )}
    </div>
  )
}
