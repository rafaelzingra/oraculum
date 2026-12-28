import { useMemo } from 'react'
import { normalizePurchaseDecimal, validPurchaseDate } from '../services/purchase'
import { disambiguate } from '../labels'
import { settingsHash } from '../services/settingsRoute'
import { categoryLabel, unitLabel, type Product } from '../types/product'
import { ProductSearchBox } from './ProductSearchBox'
import type { SearchOption } from '../utils/productSearch'
import type { PurchaseInput } from '../types/purchase'
import type { Store } from '../types/store'
import { Button, Field, Message } from './Visual'
import { useI18n } from '../i18n/I18nContext'
import { translate } from '../i18n/translate'

/** {@code unitChangedTo}: unidade nova do produto, quando a do item gravado era outra (Feature 020, Grill Q4). */
export type DraftItem = { productId: string; quantity: string; unitPrice: string; unitChangedTo?: string }
export type PurchaseDraft = { date: string; storeId: string; items: DraftItem[] }
export const blankItem = (): DraftItem => ({ productId: '', quantity: '', unitPrice: '' })
export const invalidPurchaseMessage = () => translate('purchase.invalid')

/** Regras da Feature 014 sobre o rascunho; {@code null} quando algum campo é inválido. */
export function draftToInput(draft: PurchaseDraft, stores: Store[], products: Product[]): PurchaseInput | null {
  const items = draft.items.map((entry) => ({
    productId: entry.productId,
    quantity: normalizePurchaseDecimal(entry.quantity, 'quantity'),
    unitPrice: normalizePurchaseDecimal(entry.unitPrice, 'price'),
  }))
  if (!validPurchaseDate(draft.date) || !stores.some((store) => store.id === draft.storeId) || items.length === 0
    || items.some((entry) => !products.some((product) => product.id === entry.productId)
      || entry.quantity === null || entry.unitPrice === null)) return null
  return {
    date: draft.date, storeId: draft.storeId,
    items: items.map((entry) => ({ productId: entry.productId, quantity: entry.quantity!, unitPrice: entry.unitPrice! })),
  }
}

/**
 * Campos de data, mercado e itens do registro (Feature 014) e da edição (Feature 020). A edição usa rótulos com
 * o prefixo "Edit" para os dois formulários serem distinguíveis na tela.
 */
export function PurchaseFormFields({ draft, onChange, stores, products, busy, editing = false }: {
  draft: PurchaseDraft
  onChange: (draft: PurchaseDraft) => void
  stores: Store[]
  products: Product[]
  busy: boolean
  editing?: boolean
}) {
  const { t } = useI18n()

  const options = useMemo<SearchOption[]>(() => products.map((product) => ({
    value: product.id, name: product.name, category: categoryLabel(product.category), unit: product.unit,
  })), [products])

  function changeItem(index: number, patch: Partial<DraftItem>) {
    onChange({ ...draft, items: draft.items.map((entry, i) => i === index ? { ...entry, ...patch } : entry) })
  }

  return (
    <>
      <Field label={t(editing ? 'purchase.date_edit' : 'purchase.date')} type="date" value={draft.date}
        onChange={(event) => onChange({ ...draft, date: event.target.value })} />
      <label className="field"><span>{t(editing ? 'purchase.store_edit' : 'purchase.store')}</span>
        <select value={draft.storeId} onChange={(event) => onChange({ ...draft, storeId: event.target.value })}>
          <option value="">{t('purchase.select_store')}</option>
          {stores.map((store) => <option key={store.id} value={store.id}>{disambiguate(stores, store)}</option>)}
        </select>
      </label>
      {draft.items.map((entry, index) => (
        <div className="form purchase-item-card" key={index}>
          <ProductSearchBox label={t(editing ? 'purchase.product_edit' : 'purchase.product', { n: index + 1 })}
            options={options} value={entry.productId}
            onSelect={(option) => changeItem(index, { productId: option.value, unitChangedTo: undefined })}
            onClear={() => changeItem(index, { productId: '', unitChangedTo: undefined })}
            noResultAction={<a href={settingsHash('products')} target="_blank" rel="noopener">{t('product_search.register')}</a>} />
          {entry.unitChangedTo && (
            <Message tone="warning">{t('purchase.unit_changed', { unit: unitLabel(entry.unitChangedTo) })}</Message>
          )}
          <Field label={t(editing ? 'purchase.quantity_edit' : 'purchase.quantity', { n: index + 1 })} inputMode="decimal" value={entry.quantity}
            onChange={(event) => changeItem(index, { quantity: event.target.value })} />
          <Field label={t(editing ? 'purchase.unit_price_edit' : 'purchase.unit_price', { n: index + 1 })} inputMode="decimal" value={entry.unitPrice}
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
