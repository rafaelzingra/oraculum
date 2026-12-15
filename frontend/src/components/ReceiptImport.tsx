import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { disambiguate, productLabel } from '../labels'
import { matchesQuery, PAGE_SIZE, usePagination } from '../pagination'
import { createImportedPurchase, normalizePurchaseDecimal, validPurchaseDate } from '../services/purchase'
import {
  equivalentUnit, normalizeReceiptDescription, readReceiptQr, receiptDecimalToInput, requestReceiptDraft,
} from '../services/receipt'
import {
  nameKey, similarProducts, suggestCategory, suggestProductName, type SimilarCandidate,
} from '../services/receiptSuggestions'
import { normalizeStoreName, validStoreName } from '../services/store'
import {
  categoryLabel, isProductCategory, isProductUnit, productUnits, type Product, type ProductCategory, type ProductUnit,
} from '../types/product'
import { CategorySelect } from './CategorySelect'
import { Pagination } from './Pagination'
import type { ImportedPurchaseInput, NewProductInput, Purchase } from '../types/purchase'
import type { AiSuggestion, MatchSource, ReceiptDraft } from '../types/receipt'
import type { Store } from '../types/store'
import { PhotoCredit, ProductThumb } from './ProductThumb'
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
  /** Origem da ligação automática (Feature 036); nula quando a pessoa escolheu ou não há ligação. */
  source: MatchSource | 'name' | null
  gtin: string | null
  quantityInput: string
  priceInput: string
}

type Notice = { text: string; tone: MessageTone }
type ProductForm = { line: number; name: string; category: string; unit: string; error: string | null }
type StoreForm = { name: string; error: string | null }
/** Produto novo automático de um grupo de linhas com a mesma descrição (Feature 034, Solutions: Estado da revisão). */
type AutoProduct = { key: string; group: string; name: string; category: string; unit: string; suggestedCategory: ProductCategory | null
  /** Nome vindo da IA (Feature 037); vira falso quando a pessoa edita o nome. */
  fromAi: boolean
}

const sourceBadge: Record<MatchSource | 'name', string> = {
  description: 'Product from a previous import',
  gtin: 'Matched by barcode',
  similarity: 'Matched by similar name',
  ai: 'Suggested by AI',
  name: 'Same name as existing product',
}
const NAME_TAKEN = 'A product named this already exists.'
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

function groupOf(line: Line): string {
  return normalizeReceiptDescription(line.description)
}

function productUnit(value: string): ProductUnit | null {
  return isProductUnit(value) ? value : null
}

function cleared(line: Line): Line {
  return { ...line, productRef: '', source: null, quantityInput: '', priceInput: '' }
}

function validAuto(product: AutoProduct): boolean {
  return validLength(product.name) && isProductCategory(product.category) && isProductUnit(product.unit)
}

function describe(name: string, category: string, unit: string): string {
  return [name.trim() || 'Unnamed', categoryLabel(category), unit].filter((part) => part !== '').join(' — ')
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
  const [autoProducts, setAutoProducts] = useState<AutoProduct[]>([])
  const [attempted, setAttempted] = useState(false)
  const [uncertain, setUncertain] = useState(false)
  const [busy, setBusy] = useState(false)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [onlyOther, setOnlyOther] = useState(false)
  const [query, setQuery] = useState('')
  /** Linha (índice em lines) cuja página deve abrir depois do erro de confirmação; null quando o erro é de data ou mercado. */
  const jump = useRef<{ index: number | null } | null>(null)
  const [bulkCategory, setBulkCategory] = useState('')
  const [bulkUnit, setBulkUnit] = useState('')
  const [bulkNotice, setBulkNotice] = useState<string | null>(null)
  const [notice, setNotice] = useState<Notice | null>(null)
  const pending = useRef(false)
  const nextKey = useRef(1)
  const nextAutoKey = useRef(1)
  /** Sugestão da IA por descrição do rascunho, para o grupo marcado de novo depois de desmarcado. */
  const [aiByGroup, setAiByGroup] = useState<Map<string, AiSuggestion>>(new Map())

  function unitOf(ref: string): ProductUnit | null {
    if (ref.startsWith('p:')) return products.find((product) => product.id === ref.slice(2))?.unit ?? null
    if (ref.startsWith('n:')) {
      const key = ref.slice(2)
      const local = localProducts.find((product) => product.key === key)
      if (local) return local.unit
      return productUnit(autoProducts.find((product) => product.key === key)?.unit ?? '')
    }
    return null
  }

  /** Feature 036, Q6: o nome repete o de um produto da família ou de outro produto novo usado na compra. */
  function nameTaken(ownKey: string, name: string): boolean {
    const key = nameKey(name)
    if (products.some((product) => nameKey(product.name) === key)) return true
    const usedKeys = new Set(lines.filter((line) => line.productRef.startsWith('n:')).map((line) => line.productRef.slice(2)))
    return [...autoProducts, ...localProducts].some((product) => product.key !== ownKey && usedKeys.has(product.key)
      && nameKey(product.name) === key)
  }

  function existingCandidates(): SimilarCandidate[] {
    return products.map((product) => ({
      ref: `p:${product.id}`, name: product.name, category: product.category, unit: product.unit, kind: 'existing' as const,
    }))
  }

  /** Grill Q4 e Q5: produtos da família e produtos novos de outras linhas do rascunho. */
  function similarFor(line: Line, ownKey: string): SimilarCandidate[] {
    const drafted: SimilarCandidate[] = [
      ...autoProducts.filter((product) => product.key !== ownKey)
        .map((product) => ({ ref: `n:${product.key}`, name: product.name, category: product.category, unit: product.unit, kind: 'new' as const })),
      ...localProducts.map((product) => ({
        ref: `n:${product.key}`, name: product.name, category: product.category, unit: product.unit, kind: 'new' as const,
      })),
    ]
    return similarProducts(line.description, [...existingCandidates(), ...drafted])
  }

  /** FR-002: nome, unidade e categoria sugeridos a partir do cupom e dos produtos parecidos da família. */
  function newAuto(line: Line, ai: AiSuggestion | null = null): AutoProduct {
    const aiCategory = ai?.category && isProductCategory(ai.category) ? ai.category : null
    const category = aiCategory ?? suggestCategory(line.description, similarProducts(line.description, existingCandidates()))
    return {
      key: `auto-${nextAutoKey.current++}`, group: groupOf(line), name: ai ? ai.name : suggestProductName(line.description),
      category: category ?? 'other', unit: equivalentUnit(line.unit), suggestedCategory: category, fromAi: ai !== null,
    }
  }

  /** Um produto novo só existe enquanto o grupo dele está marcado: as linhas que o usavam ficam sem produto. */
  function dropAutos(keys: string[], nextLines: Line[]) {
    setAutoProducts((current) => current.filter((product) => !keys.includes(product.key)))
    setSelected((current) => new Set([...current].filter((key) => !keys.includes(key))))
    setLines(nextLines.map((line) => keys.some((key) => line.productRef === `n:${key}`) ? cleared(line) : line))
  }

  function setMarked(line: Line, marked: boolean) {
    const group = groupOf(line)
    if (marked) {
      const auto = newAuto(line, aiByGroup.get(group) ?? null)
      setProductForm(null)
      setAutoProducts((current) => [...current.filter((product) => product.group !== group), auto])
      setLines((current) => current.map((entry) => groupOf(entry) === group
        ? withProduct(entry, `n:${auto.key}`, productUnit(auto.unit)) : entry))
      return
    }
    const auto = autoProducts.find((product) => product.group === group)
    if (auto) dropAutos([auto.key], lines.map((entry) => groupOf(entry) === group ? cleared(entry) : entry))
  }

  function applySimilar(line: Line, ref: string) {
    const group = groupOf(line)
    const unit = unitOf(ref)
    const nextLines = lines.map((entry) => groupOf(entry) === group ? withProduct(entry, ref, unit) : entry)
    const auto = autoProducts.find((product) => product.group === group)
    if (auto) dropAutos([auto.key], nextLines)
    else setLines(nextLines)
  }

  function updateAuto(key: string, patch: Partial<Pick<AutoProduct, 'name' | 'category' | 'unit'>>) {
    setAutoProducts((current) => current.map((product) => product.key === key
      ? { ...product, ...patch, ...(patch.name !== undefined ? { fromAi: false } : {}) } : product))
    if (patch.unit !== undefined) {
      const unit = productUnit(patch.unit)
      setLines((current) => current.map((entry) => entry.productRef === `n:${key}` ? withProduct(entry, entry.productRef, unit) : entry))
    }
  }

  /** Feature 035: aplica categoria e/ou unidade de uma vez aos produtos novos selecionados (grupos), sem mexer nos demais. */
  function applyBulk() {
    const keys = autoProducts.filter((product) => selected.has(product.key)).map((product) => product.key)
    if (keys.length === 0 || (bulkCategory === '' && bulkUnit === '')) return
    const unit = productUnit(bulkUnit)
    setAutoProducts((current) => current.map((product) => keys.includes(product.key) ? {
      ...product,
      ...(bulkCategory !== '' ? { category: bulkCategory } : {}),
      ...(unit !== null ? { unit } : {}),
    } : product))
    if (unit !== null) {
      const nextLines = lines.map((entry) => keys.some((key) => entry.productRef === `n:${key}`)
        ? withProduct(entry, entry.productRef, unit) : entry)
      setLines(nextLines)
      const empty = nextLines.filter((entry, index) => entry !== lines[index] && (entry.quantityInput === '' || entry.priceInput === '')).length
      setBulkNotice(empty > 0 ? (empty === 1 ? '1 line needs quantity and price.' : `${empty} lines need quantity and price.`) : null)
    } else {
      setBulkNotice(null)
    }
    setSelected(new Set())
    setBulkCategory('')
    setBulkUnit('')
  }

  function toggleSelected(key: string, checked: boolean) {
    setSelected((current) => {
      const next = new Set(current)
      if (checked) next.add(key)
      else next.delete(key)
      return next
    })
  }

  function removeLine(id: number) {
    const nextLines = lines.filter((entry) => entry.id !== id)
    const orphans = autoProducts.filter((product) => !nextLines.some((entry) => groupOf(entry) === product.group))
    dropAutos(orphans.map((product) => product.key), nextLines)
  }

  /** Q1: quantidade e preço vêm do cupom só quando a unidade do cupom equivale à do produto. */
  function withProduct(line: Line, ref: string, unit: ProductUnit | null): Line {
    const same = unit !== null && equivalentUnit(line.unit) === unit
    return {
      ...line, productRef: ref, source: null,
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
    setAutoProducts([])
    setSelected(new Set())
    setOnlyOther(false)
    setQuery('')
    setBulkCategory('')
    setBulkUnit('')
    setBulkNotice(null)
    setAttempted(false)
    setUncertain(false)
  }

  /** FR-001 e FR-012: itens sem associação vêm marcados, com um produto novo por descrição. */
  function startReview(draft: ReceiptDraft) {
    const autos: AutoProduct[] = []
    // A associação é por descrição: a primeira sugestão do servidor vale para todas as linhas do mesmo grupo.
    const suggestionByGroup = new Map<string, { product: Product; source: MatchSource }>()
    for (const item of draft.items) {
      const product = item.suggestedProduct && products.find((entry) => entry.id === item.suggestedProduct?.id)
      const group = normalizeReceiptDescription(item.description)
      if (product && item.matchSource && !suggestionByGroup.has(group)) suggestionByGroup.set(group, { product, source: item.matchSource })
    }
    // Feature 036, Q6: nome sugerido igual ao de produto existente liga a ele; entre existentes vale o primeiro por nome.
    const ai = new Map<string, AiSuggestion>()
    for (const item of draft.items) {
      const group = normalizeReceiptDescription(item.description)
      if (item.aiSuggestion && !ai.has(group)) ai.set(group, item.aiSuggestion)
    }
    setAiByGroup(ai)
    const byName = [...products].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' }))
    const nameLinks = new Map<string, { product: Product } | { auto: AutoProduct }>()
    setLines(draft.items.map((item, index) => {
      const line: Line = {
        id: index, description: item.description, quantity: item.quantity, unit: item.unit, unitPrice: item.unitPrice,
        productRef: '', source: null, gtin: item.gtin, quantityInput: '', priceInput: '',
      }
      const group = groupOf(line)
      const suggestion = suggestionByGroup.get(group)
      if (suggestion) return { ...withProduct(line, `p:${suggestion.product.id}`, suggestion.product.unit), source: suggestion.source }
      let link = nameLinks.get(group)
      if (!link) {
        const key = nameKey(ai.get(group)?.name ?? suggestProductName(line.description))
        const existing = byName.find((product) => nameKey(product.name) === key)
        const sameName = autos.find((product) => nameKey(product.name) === key)
        if (existing) link = { product: existing }
        else if (sameName) link = { auto: sameName }
        else {
          link = { auto: newAuto(line, ai.get(group) ?? null) }
          autos.push(link.auto)
        }
        nameLinks.set(group, link)
      }
      if ('product' in link) return { ...withProduct(line, `p:${link.product.id}`, link.product.unit), source: 'name' as const }
      return withProduct(line, `n:${link.auto.key}`, productUnit(link.auto.unit))
    }))
    setAutoProducts(autos)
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
      setProductForm({ line: line.id, name: suggestProductName(line.description), category: '',
        unit: equivalentUnit(line.unit), error: null })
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
    if (nameTaken('', productForm.name)) {
      setProductForm({ ...productForm, error: NAME_TAKEN })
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
    const usedKeys = new Set(lines.filter((line) => line.productRef.startsWith('n:')).map((line) => line.productRef.slice(2)))
    const usedAutos = autoProducts.filter((product) => usedKeys.has(product.key))
    const badAuto = (product: AutoProduct) => usedKeys.has(product.key) && (!validAuto(product) || nameTaken(product.key, product.name))
    if (lines.length === 0 || !validPurchaseDate(date) || !storeValid || usedAutos.some((product) => !validAuto(product) || nameTaken(product.key, product.name))
      || parsed.some((entry) => unitOf(entry.line.productRef) === null || entry.quantity === null || entry.unitPrice === null)) {
      setNotice({ text: 'Review the highlighted fields before confirming.', tone: 'error' })
      // Feature 035: o filtro "Other" esconderia os campos destacados; a busca também (Feature 039).
      changeFilter(false)
      setQuery('')
      // Feature 039, Q7: leva à página do primeiro campo inválido; produto novo vale na primeira linha do grupo.
      const firstInvalid = !validPurchaseDate(date) || !storeValid ? -1 : parsed.findIndex((entry, index) => {
        const auto = autoProducts.find((product) => product.group === groupOf(entry.line))
        const ownsAuto = auto !== undefined && lines.findIndex((other) => groupOf(other) === auto.group) === index
        return (ownsAuto && badAuto(auto)) || unitOf(entry.line.productRef) === null || entry.quantity === null || entry.unitPrice === null
      })
      jump.current = { index: firstInvalid >= 0 ? firstInvalid : null }
      return
    }
    // Produtos novos na ordem em que aparecem nas linhas; os automáticos já foram validados acima (FR-004).
    const newProducts: NewProductInput[] = [...usedKeys].map((key) => {
      const auto = autoProducts.find((product) => product.key === key)
      return auto ? { key, name: auto.name.trim(), category: auto.category, unit: auto.unit as ProductUnit }
        : localProducts.find((product) => product.key === key)!
    })
    const input: ImportedPurchaseInput = {
      date,
      ...(storeRef === 'new' ? { newStore: { name: newStoreName! } } : { storeId: storeRef.slice(2) }),
      ...(newProducts.length > 0 ? { newProducts } : {}),
      accessKey: phase.draft.accessKey,
      items: parsed.map(({ line, quantity, unitPrice }) => {
        const description = normalizeReceiptDescription(line.description)
        return {
          ...(line.productRef.startsWith('p:') ? { productId: line.productRef.slice(2) } : { newProductKey: line.productRef.slice(2) }),
          quantity: quantity!,
          unitPrice: unitPrice!,
          ...(line.gtin !== null ? { receiptGtin: line.gtin } : {}),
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

  /** Linhas escondidas pelo filtro continuam em lines e na confirmação (Solutions, Estado de lote e filtro). */
  function productNameOf(ref: string): string {
    if (ref.startsWith('p:')) return products.find((product) => product.id === ref.slice(2))?.name ?? ''
    const key = ref.slice(2)
    return autoProducts.find((product) => product.key === key)?.name ?? localProducts.find((product) => product.key === key)?.name ?? ''
  }

  /** Filtro e busca valem por grupo: o grupo aparece inteiro se qualquer linha dele passa (Feature 039, Q7). */
  const visibleGroups = new Set<string>()
  for (const line of lines) {
    const group = groupOf(line)
    if (visibleGroups.has(group)) continue
    const otherOk = !onlyOther || autoProducts.some((product) => product.group === group && product.category === 'other')
    if (otherOk && (query.trim() === '' || lines.some((entry) => groupOf(entry) === group
      && (matchesQuery(entry.description, query) || matchesQuery(productNameOf(entry.productRef), query))))) visibleGroups.add(group)
  }
  const visible = (line: Line) => visibleGroups.has(groupOf(line))

  function changeFilter(checked: boolean) {
    setOnlyOther(checked)
    setSelected(new Set())
  }

  function changeQuery(value: string) {
    setQuery(value)
    setSelected(new Set())
  }

  const reviewing = phase.name === 'review'
  const visibleLines = lines.filter(visible)
  const visibleCount = visibleLines.length
  const filtering = onlyOther || query.trim() !== ''
  const pagination = usePagination<Line, HTMLHeadingElement>(visibleLines, [onlyOther, query].join('|'))
  const indexById = new Map(lines.map((line, index) => [line.id, index]))

  // Depois do erro de confirmação: abre a página do campo inválido e foca o primeiro campo destacado.
  useEffect(() => {
    const target = jump.current
    if (!target || filtering) return
    const page = target.index === null ? pagination.page : Math.floor(target.index / PAGE_SIZE) + 1
    if (pagination.page !== page) {
      pagination.setPage(page)
      return
    }
    jump.current = null
    document.querySelector<HTMLElement>('.receipt-review [aria-invalid="true"]')?.focus()
  })
  const shownAutos = autoProducts.filter((product) => lines.some((line) => visible(line) && groupOf(line) === product.group))
  const selectedCount = autoProducts.filter((product) => selected.has(product.key)).length
  const newProductCount = new Set(lines.filter((line) => line.productRef.startsWith('n:')).map((line) => line.productRef)).size

  return (
    <Panel className="receipt-import" id="receipt-import">
      <div className="panel-heading"><h2 tabIndex={-1} ref={pagination.headingRef}>Import receipt</h2></div>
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
              {stores.map((store) => <option key={store.id} value={`s:${store.id}`}>{disambiguate(stores, store)}</option>)}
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
          {lines.length > 0 && <Field label="Search receipt items" type="search" value={query}
            onChange={(event) => changeQuery(event.target.value)} />}
          {autoProducts.length > 0 && (
            <div className="receipt-inline-form receipt-bulk">
              <label className="receipt-toggle">
                <input type="checkbox" checked={onlyOther} disabled={busy} onChange={(event) => changeFilter(event.target.checked)} />
                Show only items in Other
              </label>
              {filtering && <span className="receipt-reference">Showing {visibleCount} of {lines.length} items</span>}
              <div className="form-actions">
                <Button type="button" variant="secondary" disabled={busy} onClick={() => setSelected(new Set(shownAutos.map((product) => product.key)))}>
                  Select all matching
                </Button>
                <Button type="button" variant="secondary" disabled={busy} onClick={() => setSelected(new Set())}>Clear selection</Button>
              </div>
              <span className="receipt-reference">{selectedCount} selected</span>
              <CategorySelect label="Bulk category" value={bulkCategory} onChange={setBulkCategory} />
              <label className="field"><span>Bulk unit</span>
                <select value={bulkUnit} onChange={(event) => setBulkUnit(event.target.value)}>
                  <option value="">Select a unit</option>
                  {productUnits.map((unit) => <option key={unit} value={unit}>{unit}</option>)}
                </select>
              </label>
              <Button type="button" disabled={busy || selectedCount === 0 || (bulkCategory === '' && bulkUnit === '')} onClick={applyBulk}>
                Apply to {selectedCount} selected items
              </Button>
              {bulkNotice && <Message tone="warning">{bulkNotice}</Message>}
            </div>
          )}
          {visibleCount === 0 && lines.length > 0 && <Message>{onlyOther && query.trim() === '' ? 'No items in Other.' : 'No items match.'}</Message>}
          {lines.length > 0 && autoProducts.length === 0 && filtering && <span className="receipt-reference">Showing {visibleCount} of {lines.length} items</span>}
          {pagination.pageItems.map((line) => {
            const index = indexById.get(line.id)!
            const label = `Receipt item ${index + 1}`
            const quantityInvalid = (attempted || line.quantityInput !== '') && normalizePurchaseDecimal(line.quantityInput, 'quantity') === null
            const priceInvalid = (attempted || line.priceInput !== '') && normalizePurchaseDecimal(line.priceInput, 'price') === null
            const noEquivalence = line.productRef !== '' && equivalentUnit(line.unit) !== unitOf(line.productRef)
            const group = groupOf(line)
            const first = lines.findIndex((entry) => groupOf(entry) === group)
            const auto = autoProducts.find((product) => product.group === group)
            const similar = auto && first === index ? similarFor(line, auto.key) : []
            return (
              <div className="receipt-line" key={line.id} data-testid="receipt-line">
                {line.productRef.startsWith('p:') && (() => {
                  const chosen = products.find((product) => product.id === line.productRef.slice(2))
                  return chosen ? <ProductThumb category={chosen.category} photoUrl={chosen.photoUrl} /> : null
                })()}
                <strong>{line.description}</strong>
                <span className="receipt-reference">
                  Receipt: {receiptDecimalToInput(line.quantity)} {line.unit} × R$ {receiptDecimalToInput(line.unitPrice)}
                </span>
                {line.source !== null && <span className="receipt-badge">{sourceBadge[line.source]}</span>}
                {first === index && (
                  <label className="receipt-toggle">
                    <input type="checkbox" checked={auto !== undefined} disabled={busy}
                      onChange={(event) => setMarked(line, event.target.checked)} />
                    Create new product
                  </label>
                )}
                {auto && first !== index && <span className="receipt-reference">Same new product as item {first + 1}</span>}
                {auto && first === index && (
                  <div className="receipt-inline-form">
                    <label className="receipt-toggle">
                      <input type="checkbox" checked={selected.has(auto.key)} disabled={busy}
                        onChange={(event) => toggleSelected(auto.key, event.target.checked)} />
                      Select item {index + 1}
                    </label>
                    <Field label={`${label} name for new product`} value={auto.name} aria-invalid={attempted && (!validLength(auto.name) || nameTaken(auto.key, auto.name))}
                      onChange={(event) => updateAuto(auto.key, { name: event.target.value })} />
                    {attempted && !validLength(auto.name) && <span className="field-error">Product name must contain 2 to 50 characters.</span>}
                    {attempted && validLength(auto.name) && nameTaken(auto.key, auto.name) && <span className="field-error">{NAME_TAKEN}</span>}
                    <CategorySelect label={`${label} category for new product`} value={auto.category}
                      invalid={attempted && !isProductCategory(auto.category)}
                      onChange={(category) => updateAuto(auto.key, { category })} />
                    {auto.fromAi && <span className="receipt-badge">{sourceBadge.ai}</span>}
                    {auto.suggestedCategory !== null && auto.category === auto.suggestedCategory
                      && <span className="receipt-badge">Suggested category</span>}
                    {auto.suggestedCategory === null && auto.category === 'other'
                      && <span className="receipt-badge">Category not identified</span>}
                    <label className="field"><span>{label} unit for new product</span>
                      <select value={auto.unit} aria-invalid={attempted && !isProductUnit(auto.unit)}
                        onChange={(event) => updateAuto(auto.key, { unit: event.target.value })}>
                        <option value="">Select a unit</option>
                        {productUnits.map((unit) => <option key={unit} value={unit}>{unit}</option>)}
                      </select>
                    </label>
                    {similar.length > 0 && (
                      <div className="receipt-similar">
                        <span>Similar products</span>
                        {similar.map((candidate) => (
                          <Button key={candidate.ref} type="button" variant="secondary" disabled={busy}
                            onClick={() => applySimilar(line, candidate.ref)}>
                            Use {describe(candidate.name, candidate.category, candidate.unit)}{candidate.kind === 'new' ? ' (new)' : ''}
                          </Button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
                {!auto && <label className="field"><span>{label} product</span>
                  <select value={line.productRef} aria-invalid={attempted && unitOf(line.productRef) === null}
                    onChange={(event) => selectProduct(line, event.target.value)}>
                    <option value="">Select a product</option>
                    {products.map((product) => <option key={product.id} value={`p:${product.id}`}>
                      {productLabel(product)}
                    </option>)}
                    {localProducts.map((product) => <option key={product.key} value={`n:${product.key}`}>
                      {product.name} — {categoryLabel(product.category)} — {product.unit} (new)
                    </option>)}
                    {autoProducts.map((product) => <option key={product.key} value={`n:${product.key}`}>
                      {describe(product.name, product.category, product.unit)} (new)
                    </option>)}
                    <option value={CREATE}>Create new product...</option>
                  </select>
                </label>}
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
                  onClick={() => removeLine(line.id)}>Remove {label.toLowerCase()}</Button>
              </div>
            )
          })}
          <Pagination pagination={pagination} showTotal={filtering} />
          <PhotoCredit visible={lines.some((line) => line.productRef.startsWith('p:')
            && Boolean(products.find((product) => product.id === line.productRef.slice(2))?.photoUrl))} />
          {newProductCount > 0 && <p className="receipt-summary">
            {newProductCount === 1 ? '1 new product will be created.' : `${newProductCount} new products will be created.`}
          </p>}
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
