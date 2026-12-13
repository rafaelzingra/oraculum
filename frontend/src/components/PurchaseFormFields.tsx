import { normalizePurchaseDecimal, validPurchaseDate } from '../services/purchase'
import { categoryLabel, type Product } from '../types/product'
import type { PurchaseInput } from '../types/purchase'
import type { Store } from '../types/store'
import { Button, Field, Message } from './Visual'

/** {@code unitChangedTo}: unidade nova do produto, quando a do item gravado era outra (Feature 020, Grill Q4). */
export type DraftItem = { productId: string; quantity: string; unitPrice: string; unitChangedTo?: string }
export type PurchaseDraft = { date: string; storeId: string; items: DraftItem[] }
export const blankItem = (): DraftItem => ({ productId: '', quantity: '', unitPrice: '' })
export const invalidPurchaseMessage = 'Enter a valid date, store, product, quantity and unit price.'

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
  const label = (text: string) => editing ? `Edit ${text.charAt(0).toLowerCase()}${text.slice(1)}` : text
  const item = (index: number) => editing ? `edited item ${index + 1}` : `item ${index + 1}`

  function changeItem(index: number, patch: Partial<DraftItem>) {
    onChange({ ...draft, items: draft.items.map((entry, i) => i === index ? { ...entry, ...patch } : entry) })
  }

  return (
    <>
      <Field label={label('Purchase date')} type="date" value={draft.date}
        onChange={(event) => onChange({ ...draft, date: event.target.value })} />
      <label className="field"><span>{label('Purchase store')}</span>
        <select value={draft.storeId} onChange={(event) => onChange({ ...draft, storeId: event.target.value })}>
          <option value="">Select a store</option>
          {stores.map((store) => <option key={store.id} value={store.id}>{store.name} — {store.id}</option>)}
        </select>
      </label>
      {draft.items.map((entry, index) => (
        <div className="form purchase-item-card" key={index}>
          <label className="field"><span>{label(`Purchase product ${index + 1}`)}</span>
            <select value={entry.productId}
              onChange={(event) => changeItem(index, { productId: event.target.value, unitChangedTo: undefined })}>
              <option value="">Select a product</option>
              {products.map((product) => <option key={product.id} value={product.id}>
                {product.name} — {categoryLabel(product.category)} — {product.unit} — {product.id}
              </option>)}
            </select>
          </label>
          {entry.unitChangedTo && (
            <Message tone="warning">Unit changed to {entry.unitChangedTo}. Enter quantity and price again.</Message>
          )}
          <Field label={label(`Quantity ${index + 1}`)} inputMode="decimal" value={entry.quantity}
            onChange={(event) => changeItem(index, { quantity: event.target.value })} />
          <Field label={label(`Unit price ${index + 1}`)} inputMode="decimal" value={entry.unitPrice}
            onChange={(event) => changeItem(index, { unitPrice: event.target.value })} />
          {draft.items.length > 1 && <Button type="button" variant="secondary" disabled={busy}
            onClick={() => onChange({ ...draft, items: draft.items.filter((_, i) => i !== index) })}>
            Remove {item(index)}</Button>}
        </div>
      ))}
      <Button type="button" variant="secondary" disabled={busy}
        onClick={() => onChange({ ...draft, items: [...draft.items, blankItem()] })}>{editing ? 'Add edited item' : 'Add item'}</Button>
    </>
  )
}
