import { useRef, useState, type ChangeEvent } from 'react'
import { createImportedPurchase, normalizePurchaseDecimal, validPurchaseDate } from '../services/purchase'
import {
  equivalentUnit, normalizeReceiptDescription, readReceiptQr, receiptDecimalToInput, requestReceiptDraft,
} from '../services/receipt'
import { normalizeStoreName, validStoreName } from '../services/store'
import { categoryLabel, isProductCategory, isProductUnit, productUnits, type Product, type ProductUnit } from '../types/product'
import { CategorySelect } from './CategorySelect'
import type { ImportedPurchaseInput, NewProductInput, Purchase } from '../types/purchase'
import type { ReceiptDraft } from '../types/receipt'
import type { Store } from '../types/store'
import { Button, Field, Message, Panel, type MessageTone } from './Visual'

type Phase =
  | { name: 'idle' }
  | { name: 'reading' }
  | { name: 'consulting'; qr: string }
  | { name: 'failed'; kind: 'qr' | 'unsupported' | 'lookup' | 'error'; message: string; qr?: string }
  | { name: 'review'; draft: ReceiptDraft }

type Line = {
  id: number
  description: string
  quantity: string
  unit: string
  unitPrice: string
  productRef: string
  suggested: boolean
  quantityInput: string
  priceInput: string
}

type Notice = { text: string; tone: MessageTone }
type ProductForm = { line: number; name: string; category: string; unit: string; error: string | null }
type StoreForm = { name: string; error: string | null }

const CREATE = '__create'
const MAX_DESCRIPTION = 120

const failureText: Record<'qr' | 'unsupported' | 'lookup', string> = {
  qr: 'Could not read the QR code in this photo.',
  unsupported: 'This receipt is not supported. Only NFC-e receipts from São Paulo can be imported.',
  lookup: 'Could not look up this receipt at SEFAZ right now.',
}

function nameSuggestion(value: string): string {
  return [...value.trim()].slice(0, 50).join('').trim()
}

function validLength(value: string): boolean {
  const length = [...value.trim()].length
  return length >= 2 && length <= 50
}

export function ReceiptImport({ products, stores, onImported, onUncertain, onManual }: {
  products: Product[]
  stores: Store[]
  onImported: (purchase: Purchase, created: { store: boolean; products: boolean }) => void
  onUncertain: () => void
  onManual: () => void
}) {
  const [phase, setPhase] = useState<Phase>({ name: 'idle' })
  const [lines, setLines] = useState<Line[]>([])
  const [date, setDate] = useState('')
  const [storeRef, setStoreRef] = useState('')
  const [newStoreName, setNewStoreName] = useState<string | null>(null)
  const [storeForm, setStoreForm] = useState<StoreForm | null>(null)
  const [localProducts, setLocalProducts] = useState<NewProductInput[]>([])
  const [productForm, setProductForm] = useState<ProductForm | null>(null)
  const [attempted, setAttempted] = useState(false)
  const [uncertain, setUncertain] = useState(false)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<Notice | null>(null)
  const pending = useRef(false)
  const nextKey = useRef(1)

  function unitOf(ref: string): ProductUnit | null {
    if (ref.startsWith('p:')) return products.find((product) => product.id === ref.slice(2))?.unit ?? null
    if (ref.startsWith('n:')) return localProducts.find((product) => product.key === ref.slice(2))?.unit ?? null
    return null
  }

  /** Q1: quantidade e preço vêm do cupom só quando a unidade do cupom equivale à do produto. */
  function withProduct(line: Line, ref: string, unit: ProductUnit | null): Line {
    const same = unit !== null && equivalentUnit(line.unit) === unit
    return {
      ...line, productRef: ref, suggested: false,
      quantityInput: same ? receiptDecimalToInput(line.quantity) : '',
      priceInput: same ? receiptDecimalToInput(line.unitPrice) : '',
    }
  }

  function reset() {
    setPhase({ name: 'idle' })
    setLines([])
    setDate('')
    setStoreRef('')
    setNewStoreName(null)
    setStoreForm(null)
    setLocalProducts([])
    setProductForm(null)
    setAttempted(false)
    setUncertain(false)
  }

  function startReview(draft: ReceiptDraft) {
    setLines(draft.items.map((item, index) => {
      const line: Line = {
        id: index, description: item.description, quantity: item.quantity, unit: item.unit, unitPrice: item.unitPrice,
        productRef: '', suggested: false, quantityInput: '', priceInput: '',
      }
      const suggestion = item.suggestedProduct && products.find((product) => product.id === item.suggestedProduct?.id)
      return suggestion ? { ...withProduct(line, `p:${suggestion.id}`, suggestion.unit), suggested: true } : line
    }))
    setDate(draft.issueDate)
    setPhase({ name: 'review', draft })
  }

  async function lookup(qr: string) {
    setPhase({ name: 'consulting', qr })
    const result = await requestReceiptDraft(qr)
    if (result.ok) startReview(result.draft)
    else setPhase({ name: 'failed', kind: result.kind, message: result.message, qr })
  }

  async function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file || pending.current) return
    pending.current = true
    setBusy(true)
    setNotice(null)
    try {
      setPhase({ name: 'reading' })
      const qr = await readReceiptQr(file)
      if (!qr) setPhase({ name: 'failed', kind: 'qr', message: failureText.qr })
      else await lookup(qr)
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  async function retry(qr: string) {
    if (pending.current) return
    pending.current = true
    setBusy(true)
    try {
      await lookup(qr)
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  function changeLine(id: number, patch: Partial<Line>) {
    setLines((current) => current.map((line) => line.id === id ? { ...line, ...patch } : line))
  }

  function selectProduct(line: Line, ref: string) {
    if (ref === CREATE) {
      setProductForm({ line: line.id, name: nameSuggestion(line.description), category: '',
        unit: equivalentUnit(line.unit) ?? '', error: null })
      return
    }
    setLines((current) => current.map((entry) => entry.id === line.id ? withProduct(entry, ref, unitOf(ref)) : entry))
  }

  function saveProduct() {
    if (!productForm) return
    if (!validLength(productForm.name)) {
      setProductForm({ ...productForm, error: 'Product name must contain 2 to 50 characters.' })
      return
    }
    if (!isProductCategory(productForm.category)) {
      setProductForm({ ...productForm, error: 'Select a product category.' })
      return
    }
    if (!isProductUnit(productForm.unit)) {
      setProductForm({ ...productForm, error: 'Select a product unit.' })
      return
    }
    const product: NewProductInput = {
      key: `new-${nextKey.current++}`, name: productForm.name.trim(), category: productForm.category, unit: productForm.unit,
    }
    setLocalProducts((current) => [...current, product])
    setLines((current) => current.map((entry) => entry.id === productForm.line
      ? withProduct(entry, `n:${product.key}`, product.unit) : entry))
    setProductForm(null)
  }

  function selectStore(ref: string) {
    if (ref === CREATE && phase.name === 'review') {
      setStoreForm({ name: nameSuggestion(phase.draft.issuerName), error: null })
      return
    }
    setStoreRef(ref)
  }

  function saveStore() {
    if (!storeForm) return
    if (!validStoreName(storeForm.name)) {
      setStoreForm({ ...storeForm, error: 'Store name must contain 2 to 50 characters.' })
      return
    }
    setNewStoreName(normalizeStoreName(storeForm.name))
    setStoreRef('new')
    setStoreForm(null)
  }

  async function confirm() {
    if (pending.current || phase.name !== 'review') return
    setAttempted(true)
    const parsed = lines.map((line) => ({
      line,
      quantity: normalizePurchaseDecimal(line.quantityInput, 'quantity'),
      unitPrice: normalizePurchaseDecimal(line.priceInput, 'price'),
    }))
    const storeValid = storeRef === 'new' ? newStoreName !== null : stores.some((store) => `s:${store.id}` === storeRef)
    if (lines.length === 0 || !validPurchaseDate(date) || !storeValid
      || parsed.some((entry) => unitOf(entry.line.productRef) === null || entry.quantity === null || entry.unitPrice === null)) {
      setNotice({ text: 'Review the highlighted fields before confirming.', tone: 'error' })
      return
    }
    const usedKeys = new Set(lines.filter((line) => line.productRef.startsWith('n:')).map((line) => line.productRef.slice(2)))
    const input: ImportedPurchaseInput = {
      date,
      ...(storeRef === 'new' ? { newStore: { name: newStoreName! } } : { storeId: storeRef.slice(2) }),
      ...(usedKeys.size > 0 ? { newProducts: localProducts.filter((product) => usedKeys.has(product.key)) } : {}),
      accessKey: phase.draft.accessKey,
      items: parsed.map(({ line, quantity, unitPrice }) => {
        const description = normalizeReceiptDescription(line.description)
        return {
          ...(line.productRef.startsWith('p:') ? { productId: line.productRef.slice(2) } : { newProductKey: line.productRef.slice(2) }),
          quantity: quantity!,
          unitPrice: unitPrice!,
          ...(description && [...description].length <= MAX_DESCRIPTION ? { receiptDescription: line.description } : {}),
        }
      }),
    }
    pending.current = true
    setBusy(true)
    setNotice(null)
    try {
      const result = await createImportedPurchase(input, products, stores)
      if (result.outcome === 'success') {
        onImported(result.value, { store: input.newStore !== undefined, products: usedKeys.size > 0 })
        reset()
        setNotice({ text: 'Purchase imported from the receipt.', tone: 'success' })
      } else if (result.outcome === 'rejected') {
        setNotice({ text: `Purchase was not created. ${result.message}`, tone: 'error' })
      } else {
        setUncertain(true)
        setNotice({ text: result.message, tone: 'error' })
        onUncertain()
      }
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  const reviewing = phase.name === 'review'

  return (
    <Panel className="receipt-import">
      <div className="panel-heading"><h2>Import receipt</h2></div>
      {!reviewing && (
        <div className="receipt-actions">
          <label className={`button button--primary file-button${busy ? ' is-disabled' : ''}`}>
            Take photo
            <input type="file" accept="image/*" capture="environment" disabled={busy} onChange={(event) => void chooseFile(event)} />
          </label>
          <label className={`button button--secondary file-button${busy ? ' is-disabled' : ''}`}>
            Choose from gallery
            <input type="file" accept="image/*" disabled={busy} onChange={(event) => void chooseFile(event)} />
          </label>
        </div>
      )}
      {phase.name === 'reading' && <Message>Reading receipt...</Message>}
      {phase.name === 'consulting' && <Message>Consulting SEFAZ...</Message>}
      {phase.name === 'failed' && (
        <div className="receipt-failure">
          <Message tone="error">{phase.kind === 'error' ? phase.message : failureText[phase.kind]}</Message>
          <div className="form-actions">
            {phase.kind === 'lookup' && phase.qr && <Button type="button" variant="secondary" disabled={busy}
              onClick={() => void retry(phase.qr!)}>Try again</Button>}
            <Button type="button" variant="secondary" disabled={busy} onClick={() => { reset(); onManual() }}>Register manually</Button>
          </div>
        </div>
      )}
      {reviewing && (
        <form className="form receipt-review" onSubmit={(event) => { event.preventDefault(); void confirm() }}>
          <p className="subtitle">Receipt from {phase.draft.issuerName}. Review every item before confirming.</p>
          {phase.draft.alreadyImported && <Message tone="warning">This receipt was already imported. Confirming will create another purchase.</Message>}
          <Field label="Receipt purchase date" type="date" value={date} aria-invalid={attempted && !validPurchaseDate(date)}
            onChange={(event) => setDate(event.target.value)} />
          <label className="field"><span>Receipt store</span>
            <select value={storeRef} aria-invalid={attempted && storeRef === ''} onChange={(event) => selectStore(event.target.value)}>
              <option value="">Select a store</option>
              {stores.map((store) => <option key={store.id} value={`s:${store.id}`}>{store.name} — {store.id}</option>)}
              {newStoreName !== null && <option value="new">{newStoreName} (new)</option>}
              <option value={CREATE}>Create new store...</option>
            </select>
          </label>
          {storeForm && (
            <div className="receipt-inline-form">
              <Field label="New store name" value={storeForm.name}
                onChange={(event) => setStoreForm({ ...storeForm, name: event.target.value, error: null })} />
              {storeForm.error && <Message tone="error">{storeForm.error}</Message>}
              <div className="form-actions">
                <Button type="button" onClick={saveStore}>Create store</Button>
                <Button type="button" variant="secondary" onClick={() => setStoreForm(null)}>Cancel store</Button>
              </div>
            </div>
          )}
          {lines.length === 0 && <Message tone="error">All receipt items were removed. Cancel the import or register manually.</Message>}
          {lines.map((line, index) => {
            const label = `Receipt item ${index + 1}`
            const quantityInvalid = (attempted || line.quantityInput !== '') && normalizePurchaseDecimal(line.quantityInput, 'quantity') === null
            const priceInvalid = (attempted || line.priceInput !== '') && normalizePurchaseDecimal(line.priceInput, 'price') === null
            const noEquivalence = line.productRef !== '' && equivalentUnit(line.unit) !== unitOf(line.productRef)
            return (
              <div className="receipt-line" key={line.id} data-testid="receipt-line">
                <strong>{line.description}</strong>
                <span className="receipt-reference">
                  Receipt: {receiptDecimalToInput(line.quantity)} {line.unit} × R$ {receiptDecimalToInput(line.unitPrice)}
                </span>
                {line.suggested && <span className="receipt-badge">Product from a previous import</span>}
                <label className="field"><span>{label} product</span>
                  <select value={line.productRef} aria-invalid={attempted && unitOf(line.productRef) === null}
                    onChange={(event) => selectProduct(line, event.target.value)}>
                    <option value="">Select a product</option>
                    {products.map((product) => <option key={product.id} value={`p:${product.id}`}>
                      {product.name} — {categoryLabel(product.category)} — {product.unit} — {product.id}
                    </option>)}
                    {localProducts.map((product) => <option key={product.key} value={`n:${product.key}`}>
                      {product.name} — {categoryLabel(product.category)} — {product.unit} (new)
                    </option>)}
                    <option value={CREATE}>Create new product...</option>
                  </select>
                </label>
                {productForm?.line === line.id && (
                  <div className="receipt-inline-form">
                    <Field label="New product name" value={productForm.name}
                      onChange={(event) => setProductForm({ ...productForm, name: event.target.value, error: null })} />
                    <CategorySelect label="New product category" value={productForm.category}
                      onChange={(category) => setProductForm({ ...productForm, category, error: null })} />
                    <label className="field"><span>New product unit</span>
                      <select value={productForm.unit} onChange={(event) => setProductForm({ ...productForm, unit: event.target.value, error: null })}>
                        <option value="">Select a unit</option>
                        {productUnits.map((unit) => <option key={unit} value={unit}>{unit}</option>)}
                      </select>
                    </label>
                    {productForm.error && <Message tone="error">{productForm.error}</Message>}
                    <div className="form-actions">
                      <Button type="button" onClick={saveProduct}>Create product</Button>
                      <Button type="button" variant="secondary" onClick={() => setProductForm(null)}>Cancel product</Button>
                    </div>
                  </div>
                )}
                {noEquivalence && <Message>The receipt unit ({line.unit}) differs from the product unit. Enter quantity and unit price in the product unit.</Message>}
                <Field label={`${label} quantity`} inputMode="decimal" value={line.quantityInput} aria-invalid={quantityInvalid}
                  onChange={(event) => changeLine(line.id, { quantityInput: event.target.value })} />
                {quantityInvalid && <span className="field-error">Use a number greater than zero with up to 3 decimal places.</span>}
                <Field label={`${label} unit price`} inputMode="decimal" value={line.priceInput} aria-invalid={priceInvalid}
                  onChange={(event) => changeLine(line.id, { priceInput: event.target.value })} />
                {priceInvalid && <span className="field-error">Use a price with up to 2 decimal places.</span>}
                <Button type="button" variant="secondary" disabled={busy}
                  onClick={() => setLines((current) => current.filter((entry) => entry.id !== line.id))}>Remove {label.toLowerCase()}</Button>
              </div>
            )
          })}
          {uncertain && <Message tone="warning">Another submission may create an additional purchase; the previous outcome remains unknown.</Message>}
          <div className="form-actions receipt-confirm">
            <Button type="submit" disabled={busy || lines.length === 0}>Confirm purchase</Button>
            <Button type="button" variant="secondary" disabled={busy} onClick={() => { reset(); setNotice(null) }}>Cancel import</Button>
          </div>
        </form>
      )}
      {notice && <Message tone={notice.tone}>{notice.text}</Message>}
    </Panel>
  )
}
