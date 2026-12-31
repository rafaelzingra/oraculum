import { useEffect, useMemo, useRef, useState } from 'react'
import { normalizePurchaseDecimal, validPurchaseDate } from '../services/purchase'
import { disambiguate } from '../labels'
import { settingsHash } from '../services/settingsRoute'
import { categoryLabel, unitLabel, type Product } from '../types/product'
import { ProductSearchBox } from './ProductSearchBox'
import { quickCreateProduct } from '../services/product'
import { initialCategory } from '../utils/quickProduct'
import { translate } from '../i18n/translate'
import type { SearchOption } from '../utils/productSearch'
import type { PurchaseInput } from '../types/purchase'
import type { Store } from '../types/store'
import { Button, Field, Message } from './Visual'
import { useI18n } from '../i18n/I18nContext'
import type { TranslationKey } from '../i18n/translate'

/** {@code unitChangedTo}: unidade nova do produto, quando a do item gravado era outra (Feature 020, Grill Q4). */
export type DraftItem = { productId: string; quantity: string; unitPrice: string; unitChangedTo?: string }
export type PurchaseDraft = { date: string; storeId: string; items: DraftItem[] }
export const blankItem = (): DraftItem => ({ productId: '', quantity: '', unitPrice: '' })

/** Motivo por campo (chave de i18n); campo sem chave está válido. */
export type ItemErrors = { product?: TranslationKey; quantity?: TranslationKey; unitPrice?: TranslationKey }
export type DraftErrors = { date?: TranslationKey; store?: TranslationKey; items: ItemErrors[] }

export function hasErrors(errors: DraftErrors): boolean {
  return Boolean(errors.date || errors.store || errors.items.some((item) => item.product || item.quantity || item.unitPrice))
}

/** Regras da Feature 014 (as mesmas de {@link draftToInput}) devolvendo o motivo por campo (Feature 078). */
export function validateDraft(draft: PurchaseDraft, stores: Store[], products: Product[]): DraftErrors {
  return {
    date: validPurchaseDate(draft.date) ? undefined : 'purchase.error_date',
    store: stores.some((store) => store.id === draft.storeId) ? undefined : 'purchase.error_store',
    items: draft.items.map((entry) => ({
      product: products.some((product) => product.id === entry.productId) ? undefined : 'purchase.error_product',
      quantity: normalizePurchaseDecimal(entry.quantity, 'quantity') === null ? 'purchase.error_quantity' : undefined,
      unitPrice: normalizePurchaseDecimal(entry.unitPrice, 'price') === null ? 'purchase.error_price' : undefined,
    })),
  }
}

/** Regras da Feature 014 sobre o rascunho; {@code null} quando algum campo é inválido. */
export function draftToInput(draft: PurchaseDraft, stores: Store[], products: Product[]): PurchaseInput | null {
  if (draft.items.length === 0 || hasErrors(validateDraft(draft, stores, products))) return null
  return {
    date: draft.date, storeId: draft.storeId,
    items: draft.items.map((entry) => ({
      productId: entry.productId,
      quantity: normalizePurchaseDecimal(entry.quantity, 'quantity')!,
      unitPrice: normalizePurchaseDecimal(entry.unitPrice, 'price')!,
    })),
  }
}

/** Depois da primeira tentativa, uma mudança recalcula só o erro do campo que mudou; os outros ficam até serem corrigidos. */
export function nextErrors(previous: DraftErrors, before: PurchaseDraft, after: PurchaseDraft, fresh: DraftErrors): DraftErrors {
  if (after.items.length < before.items.length) {
    const removed = before.items.findIndex((entry, index) => entry !== after.items[index])
    const at = removed === -1 ? before.items.length - 1 : removed
    return { ...previous, items: previous.items.filter((_, index) => index !== at) }
  }
  return {
    date: before.date === after.date ? previous.date : fresh.date,
    store: before.storeId === after.storeId ? previous.store : fresh.store,
    items: after.items.map((entry, index) => {
      const old = before.items[index]
      const prev = previous.items[index] ?? {}
      if (!old) return {}
      return {
        product: old.productId === entry.productId ? prev.product : fresh.items[index]?.product,
        quantity: old.quantity === entry.quantity ? prev.quantity : fresh.items[index]?.quantity,
        unitPrice: old.unitPrice === entry.unitPrice ? prev.unitPrice : fresh.items[index]?.unitPrice,
      }
    }),
  }
}

/** Estado da validação por campo de um formulário de compra: erros, foco no primeiro inválido e recálculo por campo. */
export function useDraftValidation(stores: Store[], products: Product[]) {
  const [errors, setErrors] = useState<DraftErrors | null>(null)
  const [focusRequest, setFocusRequest] = useState(0)
  const form = useRef<HTMLFormElement>(null)
  useEffect(() => {
    if (focusRequest > 0) form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  }, [focusRequest])
  return {
    errors: errors ?? undefined,
    form,
    /** Valida ao enviar: sem erro devolve a entrada; com erro marca os campos, leva o foco ao primeiro e devolve {@code null}. */
    check(draft: PurchaseDraft): PurchaseInput | null {
      const found = validateDraft(draft, stores, products)
      if (!hasErrors(found)) {
        setErrors(null)
        return draftToInput(draft, stores, products)
      }
      setErrors(found)
      setFocusRequest((count) => count + 1)
      return null
    },
    change(before: PurchaseDraft, after: PurchaseDraft) {
      setErrors((current) => current && nextErrors(current, before, after, validateDraft(after, stores, products)))
    },
    reset() { setErrors(null) },
  }
}

/**
 * Campos de data, mercado e itens do registro (Feature 014) e da edição (Feature 020). A edição usa rótulos com
 * o prefixo "Edit" para os dois formulários serem distinguíveis na tela.
 */
export function PurchaseFormFields({ draft, onChange, stores, products, busy, editing = false, errors, onProductCreated }: {
  draft: PurchaseDraft
  onChange: (draft: PurchaseDraft) => void
  stores: Store[]
  products: Product[]
  busy: boolean
  editing?: boolean
  /** Erros por campo depois de uma tentativa de envio (Feature 078). */
  errors?: DraftErrors
  /** Feature 088: sem este retorno a opção "Adicionar «nome»" não aparece; ele põe o produto novo no catálogo da tela. */
  onProductCreated?: (product: Product) => void
}) {
  const { t } = useI18n()

  /** Feature 088: cria o produto pelo nome e o escolhe no item; devolve `true` ou o texto do erro. */
  async function createProduct(index: number, name: string): Promise<true | string> {
    const result = await quickCreateProduct(name, initialCategory(name))
    if (result.outcome !== 'success') return result.outcome === 'rejected' ? result.message : translate('product_search.quick_failed')
    onProductCreated?.(result.value)
    changeItem(index, { productId: result.value.id, unitChangedTo: undefined })
    return true
  }

  const options = useMemo<SearchOption[]>(() => products.map((product) => ({
    value: product.id, name: product.name, category: categoryLabel(product.category), unit: product.unit,
  })), [products])

  function changeItem(index: number, patch: Partial<DraftItem>) {
    onChange({ ...draft, items: draft.items.map((entry, i) => i === index ? { ...entry, ...patch } : entry) })
  }

  // Só o primeiro erro da tela é anunciado como alerta; os outros ficam ligados ao campo por aria-describedby.
  const order: (TranslationKey | undefined)[] = errors
    ? [errors.date, errors.store, ...errors.items.flatMap((item) => [item.product, item.quantity, item.unitPrice])] : []
  const firstKey = order.findIndex((key) => key !== undefined)
  const alertAt = (position: number) => position === firstKey
  const itemPosition = (index: number, field: 0 | 1 | 2) => 2 + index * 3 + field
  const storeErrorId = `${editing ? 'edit' : 'new'}-purchase-store-error`

  return (
    <>
      <Field label={t(editing ? 'purchase.date_edit' : 'purchase.date')} type="date" value={draft.date}
        error={errors?.date ? t(errors.date) : undefined} errorAlert={alertAt(0)}
        onChange={(event) => onChange({ ...draft, date: event.target.value })} />
      <div className="field-with-error">
      <label className="field"><span>{t(editing ? 'purchase.store_edit' : 'purchase.store')}</span>
        <select value={draft.storeId} aria-invalid={errors?.store ? true : undefined} aria-describedby={errors?.store ? storeErrorId : undefined}
          onChange={(event) => onChange({ ...draft, storeId: event.target.value })}>
          <option value="">{t('purchase.select_store')}</option>
          {stores.map((store) => <option key={store.id} value={store.id}>{disambiguate(stores, store)}</option>)}
        </select>
      </label>
      {errors?.store && <span className="field-error" id={storeErrorId} role={alertAt(1) ? 'alert' : undefined}>{t(errors.store)}</span>}
      </div>
      {draft.items.map((entry, index) => (
        <div className="form purchase-item-card" key={index}>
          <ProductSearchBox label={t(editing ? 'purchase.product_edit' : 'purchase.product', { n: index + 1 })}
            options={options} value={entry.productId}
            error={errors?.items[index]?.product ? t(errors.items[index].product!) : undefined} errorAlert={alertAt(itemPosition(index, 0))}
            onSelect={(option) => changeItem(index, { productId: option.value, unitChangedTo: undefined })}
            onClear={() => changeItem(index, { productId: '', unitChangedTo: undefined })}
            createOption={onProductCreated ? { onCreate: (name) => createProduct(index, name), disabled: busy } : undefined}
            noResultAction={<a href={settingsHash('products')} target="_blank" rel="noopener">{t('product_search.register')}</a>} />
          {entry.unitChangedTo && (
            <Message tone="warning">{t('purchase.unit_changed', { unit: unitLabel(entry.unitChangedTo) })}</Message>
          )}
          <Field label={t(editing ? 'purchase.quantity_edit' : 'purchase.quantity', { n: index + 1 })} inputMode="decimal" value={entry.quantity}
            error={errors?.items[index]?.quantity ? t(errors.items[index].quantity!) : undefined} errorAlert={alertAt(itemPosition(index, 1))}
            onChange={(event) => changeItem(index, { quantity: event.target.value })} />
          <Field label={t(editing ? 'purchase.unit_price_edit' : 'purchase.unit_price', { n: index + 1 })} inputMode="decimal" value={entry.unitPrice}
            error={errors?.items[index]?.unitPrice ? t(errors.items[index].unitPrice!) : undefined} errorAlert={alertAt(itemPosition(index, 2))}
            onChange={(event) => changeItem(index, { unitPrice: event.target.value })} />
          {draft.items.length > 1 && <Button type="button" variant="secondary" disabled={busy}
            onClick={() => onChange({ ...draft, items: draft.items.filter((_, i) => i !== index) })}>
            {t(editing ? 'purchase.remove_item_edit' : 'purchase.remove_item', { n: index + 1 })}</Button>}
        </div>
      ))}
      <Button type="button" variant="secondary" disabled={busy}
        onClick={() => onChange({ ...draft, items: [...draft.items, blankItem()] })}>{t(editing ? 'purchase.add_item_edit' : 'purchase.add_item')}</Button>
    </>
  )
}
