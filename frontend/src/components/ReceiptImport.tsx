import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react'
import { disambiguate } from '../labels'
import { matchesQuery, PAGE_SIZE, usePagination } from '../pagination'
import { completeReceiptTotal, createImportedPurchase, normalizePurchaseDecimal, validPurchaseDate } from '../services/purchase'
import { formatCents, itemCents } from '../services/insights'
import {
  equivalentUnit, normalizeReceiptDescription, pendingReason, readReceiptQr, receiptDecimalToInput, receiptItemTotalInput, requestReceiptDraft,
  type PendingReasonKey,
} from '../services/receipt'
import {
  nameKey, similarProducts, suggestCategory, suggestProductName, type SimilarCandidate,
} from '../services/receiptSuggestions'
import { normalizeStoreName, validStoreName } from '../services/store'
import {
  categoryLabel, isProductCategory, isProductUnit, productUnits, unitLabel, type Product, type ProductCategory, type ProductUnit,
} from '../types/product'
import { CategorySelect } from './CategorySelect'
import { ProductSearchBox } from './ProductSearchBox'
import type { SearchOption } from '../utils/productSearch'
import { Pagination } from './Pagination'
import type { ImportedPurchaseInput, NewProductInput, Purchase } from '../types/purchase'
import type { AiSuggestion, MatchSource, ReceiptDraft } from '../types/receipt'
import type { Store } from '../types/store'
import { ProductThumb } from './ProductThumb'
import { Button, Field, Message, Panel, type MessageTone } from './Visual'
import { useI18n } from '../i18n/I18nContext'
import { useLanguageChange } from '../i18n/useLanguageChange'
import { translate, type TranslationKey } from '../i18n/translate'
import { formatMoneyPrecise } from '../i18n/format'
import { completeProduct } from '../services/product'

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

const sourceBadge: Record<MatchSource | 'name', TranslationKey> = {
  description: 'receipt.badge_description',
  gtin: 'receipt.badge_gtin',
  similarity: 'receipt.badge_similarity',
  ai: 'receipt.badge_ai',
  name: 'receipt.badge_name',
}
const CREATE = '__create'
const MAX_DESCRIPTION = 120

const failureText: Record<'qr' | 'unsupported' | 'lookup', TranslationKey> = {
  qr: 'receipt.fail_qr',
  unsupported: 'receipt.fail_unsupported',
  lookup: 'receipt.fail_lookup',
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
  return [name.trim() || translate('receipt.unnamed'), categoryLabel(category), unitLabel(unit)].filter((part) => part !== '').join(' — ')
}

export function ReceiptImport({ products, stores, onImported, onUncertain, onManual }: {
  products: Product[]
  stores: Store[]
  onImported: (purchase: Purchase, created: { store: boolean; products: boolean }) => void
  onUncertain: () => void
  onManual: () => void
}) {
  const { t } = useI18n()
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
  /** Linha (id) a abrir e focar depois do erro de confirmação; null quando o erro é de data ou mercado. */
  const jump = useRef<{ id: number | null } | null>(null)
  /** Feature 080, Q1: item aberto, um por vez. */
  const [openId, setOpenId] = useState<number | null>(null)
  /** Feature 080, Q2: 0 pendente, 1 pronto; só muda em eventos (fechar item, lote, remover, confirmar, entrar na revisão). */
  const [rank, setRank] = useState<Map<number, 0 | 1>>(new Map())
  const [rankDirty, setRankDirty] = useState(false)
  /** Feature 080, Q4: o bloco de lote começa recolhido. */
  const [bulkOpen, setBulkOpen] = useState(false)
  const [bulkCategory, setBulkCategory] = useState('')
  const [bulkUnit, setBulkUnit] = useState('')
  const [bulkNotice, setBulkNotice] = useState<string | null>(null)
  const [notice, setNotice] = useState<Notice | null>(null)
  const pending = useRef(false)
  const nextKey = useRef(1)
  const nextAutoKey = useRef(1)
  /** Sugestão da IA por descrição do rascunho, para o grupo marcado de novo depois de desmarcado. */
  const [aiByGroup, setAiByGroup] = useState<Map<string, AiSuggestion>>(new Map())
  /** Feature 087: nome e categoria da regra local do servidor, por grupo, quando não há sugestão da IA. */
  const [genericByGroup, setGenericByGroup] = useState<Map<string, AiSuggestion>>(new Map())

  function unitOf(ref: string): ProductUnit | null {
    if (ref.startsWith('p:')) {
      const product = products.find((entry) => entry.id === ref.slice(2))
      if (product?.provisional) {
        // Feature 088: o provisório ainda não tem unidade confirmada; vale a da primeira linha ligada a ele.
        const first = lines.find((entry) => entry.productRef === ref)
        return first ? equivalentUnit(first.unit) : product.unit
      }
      return product?.unit ?? null
    }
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

  /** Grupo da linha → produto novo automático e linha dona (primeira do grupo), recalculado a cada renderização. */
  const autoByGroup = new Map(autoProducts.map((product) => [product.group, product]))
  const ownerByGroup = new Map<string, number>()
  for (const line of lines) if (!ownerByGroup.has(groupOf(line))) ownerByGroup.set(groupOf(line), line.id)

  /** Feature 080: motivo da pendência da linha, calculado ao vivo. */
  function reasonOf(line: Line): { reason: PendingReasonKey | null; blocking: boolean } {
    const group = groupOf(line)
    const auto = autoByGroup.get(group)
    const owns = auto !== undefined && ownerByGroup.get(group) === line.id && line.productRef === `n:${auto.key}`
    return pendingReason(line, { unitOf, ownedAuto: owns ? auto : null, nameTaken })
  }

  function rankOf(): Map<number, 0 | 1> {
    return new Map(lines.map((line) => [line.id, reasonOf(line).reason === null ? 1 : 0]))
  }

  /** Feature 075: produtos da família e produtos novos do cupom; uma lista só para todas as linhas. */
  const searchOptions = useMemo<SearchOption[]>(() => [
    ...products.map((product) => ({
      value: `p:${product.id}`, name: product.name, category: categoryLabel(product.category), unit: product.unit,
    })),
    ...[...localProducts, ...autoProducts].map((product) => ({
      value: `n:${product.key}`, name: product.name, category: categoryLabel(product.category), unit: product.unit, tag: 'new' as const,
    })),
  ], [products, localProducts, autoProducts])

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
  function newAuto(line: Line, ai: AiSuggestion | null = null, generic: AiSuggestion | null = null): AutoProduct {
    const aiCategory = ai?.category && isProductCategory(ai.category) ? ai.category : null
    const genericCategory = generic?.category && isProductCategory(generic.category) ? generic.category : null
    const category = aiCategory ?? genericCategory ?? suggestCategory(line.description, similarProducts(line.description, existingCandidates()))
    return {
      key: `auto-${nextAutoKey.current++}`, group: groupOf(line), name: ai?.name ?? generic?.name ?? suggestProductName(line.description),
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
      const auto = newAuto(line, aiByGroup.get(group) ?? null, genericByGroup.get(group) ?? null)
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
      setBulkNotice(empty > 0 ? (empty === 1 ? t('receipt.lines_need_one') : t('receipt.lines_need_other', { count: empty })) : null)
    } else {
      setBulkNotice(null)
    }
    setSelected(new Set())
    setBulkCategory('')
    setBulkUnit('')
    setRankDirty(true)
  }

  /** Feature 080, Q1: abrir outro item troca; tocar no aberto fecha; fechar reordena. */
  function toggleOpen(id: number) {
    if (openId !== null) setRankDirty(true)
    setOpenId(openId === id ? null : id)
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
    if (openId === id) setOpenId(null)
    setRankDirty(true)
  }

  /**
   * Q1: quantidade e preço vêm do cupom quando a unidade do cupom equivale à do produto. Feature 087: com unidade
   * diferente, vêm quantidade 1 e o total do item, que a pessoa pode corrigir.
   */
  function withProduct(line: Line, ref: string, linkedUnit: ProductUnit | null): Line {
    let unit = linkedUnit
    const provisional = ref.startsWith('p:') && products.find((entry) => entry.id === ref.slice(2))?.provisional === true
    if (provisional) {
      // Feature 088: a primeira linha ligada ao provisório define a unidade; as seguintes seguem a regra de unidade diferente.
      const first = lines.find((entry) => entry.id !== line.id && entry.productRef === ref)
      unit = equivalentUnit(first ? first.unit : line.unit)
    }
    const same = unit !== null && equivalentUnit(line.unit) === unit
    const total = unit !== null && !same ? receiptItemTotalInput(line.quantity, line.unitPrice) : null
    return {
      ...line, productRef: ref, source: null,
      quantityInput: same ? receiptDecimalToInput(line.quantity) : total !== null ? '1' : '',
      priceInput: same ? receiptDecimalToInput(line.unitPrice) : total ?? '',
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
    setOpenId(null)
    setBulkOpen(false)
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
    const generic = new Map<string, AiSuggestion>()
    for (const item of draft.items) {
      const group = normalizeReceiptDescription(item.description)
      if (item.genericName && !generic.has(group)) generic.set(group, { name: item.genericName, category: item.genericCategory })
    }
    setGenericByGroup(generic)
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
        const key = nameKey(ai.get(group)?.name ?? generic.get(group)?.name ?? suggestProductName(line.description))
        const existing = byName.find((product) => nameKey(product.name) === key)
        const sameName = autos.find((product) => nameKey(product.name) === key)
        if (existing) link = { product: existing }
        else if (sameName) link = { auto: sameName }
        else {
          link = { auto: newAuto(line, ai.get(group) ?? null, generic.get(group) ?? null) }
          autos.push(link.auto)
        }
        nameLinks.set(group, link)
      }
      if ('product' in link) return { ...withProduct(line, `p:${link.product.id}`, link.product.unit), source: 'name' as const }
      return withProduct(line, `n:${link.auto.key}`, productUnit(link.auto.unit))
    }))
    setAutoProducts(autos)
    setDate(draft.issueDate)
    setOpenId(null)
    setRankDirty(true)
    // Feature 086: mercado já usado para este emitente vem selecionado; sem ele, o formulário abre com o nome da nota.
    const known = draft.suggestedStore && stores.find((store) => store.id === draft.suggestedStore?.id)
    if (known) {
      setStoreRef(`s:${known.id}`)
      setStoreForm(null)
    } else {
      setStoreRef('')
      setStoreForm({ name: nameSuggestion(draft.issuerName), error: null })
    }
    setPhase({ name: 'review', draft })
  }

  // Troca de idioma: avisos e erros em estado voltam no idioma antigo; limpa e refaz a consulta que falhou.
  useLanguageChange(() => {
    setNotice(null)
    setBulkNotice(null)
    setProductForm((current) => (current ? { ...current, error: null } : current))
    setStoreForm((current) => (current ? { ...current, error: null } : current))
    if (phase.name === 'failed' && phase.kind === 'error' && phase.qr && !busy) void lookup(phase.qr)
  })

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
      if (!qr) setPhase({ name: 'failed', kind: 'qr', message: t(failureText.qr) })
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
      setProductForm({ ...productForm, error: t('receipt.name_length') })
      return
    }
    if (!isProductCategory(productForm.category)) {
      setProductForm({ ...productForm, error: t('product.select_category') })
      return
    }
    if (!isProductUnit(productForm.unit)) {
      setProductForm({ ...productForm, error: t('product.select_unit') })
      return
    }
    if (nameTaken('', productForm.name)) {
      setProductForm({ ...productForm, error: t('receipt.name_taken') })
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
      setStoreForm({ ...storeForm, error: t('receipt.store_name_length') })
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
    if (lines.length === 0 || !validPurchaseDate(date) || !storeValid || usedAutos.some((product) => !validAuto(product) || nameTaken(product.key, product.name))
      || parsed.some((entry) => unitOf(entry.line.productRef) === null || entry.quantity === null || entry.unitPrice === null)) {
      setNotice({ text: t('receipt.review_fields'), tone: 'error' })
      // Feature 035: o filtro "Other" esconderia os campos destacados; a busca também (Feature 039).
      changeFilter(false)
      setQuery('')
      // Feature 080: a ordem sai de lines (o estado rank ainda está desatualizado); abre o primeiro item com pendência que bloqueia.
      const order = rankOf()
      const sorted = [...lines].sort((a, b) => order.get(a.id)! - order.get(b.id)!)
      const target = !validPurchaseDate(date) || !storeValid ? undefined : sorted.find((entry) => reasonOf(entry).blocking)
      setRank(order)
      setRankDirty(false)
      setOpenId(target?.id ?? null)
      jump.current = { id: target?.id ?? null }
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
      receiptTotal: phase.draft.receiptTotal,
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
      const provisionalRefs = [...new Set(lines.filter((line) => line.productRef.startsWith('p:')
        && products.find((entry) => entry.id === line.productRef.slice(2))?.provisional === true).map((line) => line.productRef))]
      const toComplete = provisionalRefs.map((ref) => ({
        id: ref.slice(2),
        unit: unitOf(ref)!,
        category: suggestCategory(lines.find((line) => line.productRef === ref)!.description, []),
      }))
      const result = await createImportedPurchase(input, products, stores)
      if (result.outcome === 'success') {
        // Feature 088: a nota confirmada corrige unidade e categoria dos provisórios; falhas são ignoradas.
        const completed = await Promise.all(toComplete.map(async ({ id, unit, category }) => {
          const done = await completeProduct(id, { unit, ...(category ? { category } : {}) })
          return done.outcome === 'success'
        }))
        onImported(result.value, { store: input.newStore !== undefined, products: usedKeys.size > 0 || completed.some(Boolean) })
        reset()
        setNotice({ text: t('receipt.imported'), tone: 'success' })
      } else if (result.outcome === 'rejected') {
        setNotice({ text: t('receipt.not_created', { message: result.message }), tone: 'error' })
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

  /** Feature 089: guarda o total lido na compra já importada, sem criar outra. */
  async function saveReceiptTotal() {
    if (pending.current || phase.name !== 'review') return
    pending.current = true
    setBusy(true)
    setNotice(null)
    try {
      const result = await completeReceiptTotal(phase.draft.accessKey, phase.draft.receiptTotal)
      if (result.outcome === 'success') {
        onUncertain()
        reset()
        setNotice({ text: t('receipt.total_saved'), tone: 'success' })
      } else {
        const text = result.outcome === 'rejected' ? result.message : t('receipt.total_save_failed')
        setNotice({ text, tone: 'error' })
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
  // Estado derivado: o rank é recalculado na renderização seguinte ao evento que o marcou como desatualizado.
  if (rankDirty) {
    setRankDirty(false)
    setRank(rankOf())
  }
  const visibleLines = lines.filter(visible).sort((a, b) => (rank.get(a.id) ?? 1) - (rank.get(b.id) ?? 1))
  const visibleCount = visibleLines.length
  const filtering = onlyOther || query.trim() !== ''
  const pagination = usePagination<Line, HTMLHeadingElement>(visibleLines, [onlyOther, query].join('|'))
  const indexById = new Map(lines.map((line, index) => [line.id, index]))

  // Depois do erro de confirmação: abre a página do item com pendência, com o painel aberto, e foca o primeiro campo destacado.
  useEffect(() => {
    const target = jump.current
    if (!target || filtering) return
    const position = target.id === null ? -1 : visibleLines.findIndex((line) => line.id === target.id)
    const page = position < 0 ? pagination.page : Math.floor(position / PAGE_SIZE) + 1
    if (pagination.page !== page) {
      pagination.setPage(page)
      return
    }
    if (target.id !== null && position >= 0 && openId !== target.id) return
    jump.current = null
    const scope = target.id !== null && position >= 0 ? `[data-line-id="${target.id}"]` : '.receipt-review'
    document.querySelector<HTMLElement>(`${scope} [aria-invalid="true"]`)?.focus()
  })
  // Abrir um item o traz para a área visível.
  useEffect(() => {
    if (openId !== null) document.querySelector(`[data-line-id="${openId}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [openId])
  const shownAutos = autoProducts.filter((product) => lines.some((line) => visible(line) && groupOf(line) === product.group))
  const selectedCount = autoProducts.filter((product) => selected.has(product.key)).length
  const newProductCount = new Set(lines.filter((line) => line.productRef.startsWith('n:')).map((line) => line.productRef)).size
  // Feature 080, Q3: resumo do cupom inteiro (não da lista filtrada nem da página).
  const readyCount = lines.filter((line) => reasonOf(line).reason === null).length
  const totalValue = lines.reduce((sum, line) => {
    const quantity = normalizePurchaseDecimal(line.quantityInput, 'quantity')
    const price = normalizePurchaseDecimal(line.priceInput, 'price')
    return quantity !== null && price !== null ? sum + Number(quantity) * Number(price) : sum
  }, 0)
  // Feature 089: o total da nota fica fixo; a diferença para os itens atuais da revisão muda ao vivo.
  const itemsCents = lines.reduce((sum, line) => {
    const quantity = normalizePurchaseDecimal(line.quantityInput, 'quantity')
    const price = normalizePurchaseDecimal(line.priceInput, 'price')
    return quantity !== null && price !== null ? sum + itemCents(quantity, price) : sum
  }, 0)
  const receiptCents = reviewing ? Math.round(Number(phase.draft.receiptTotal) * 100) : 0
  const undetailedCents = receiptCents - itemsCents
  const count = (one: 'receipt.summary_items_one' | 'receipt.summary_ready_one' | 'receipt.summary_new_one',
    other: 'receipt.summary_items_other' | 'receipt.summary_ready_other' | 'receipt.summary_new_other', value: number) =>
    value === 1 ? t(one) : t(other, { count: value })
  const summaryText = t('receipt.summary', {
    items: count('receipt.summary_items_one', 'receipt.summary_items_other', lines.length),
    ready: count('receipt.summary_ready_one', 'receipt.summary_ready_other', readyCount),
    new: count('receipt.summary_new_one', 'receipt.summary_new_other', newProductCount),
    total: formatMoneyPrecise(totalValue),
  })
  // O texto visível atualiza a cada mudança; só o anúncio para leitores de tela espera 1 s sem mudanças.
  const [announced, setAnnounced] = useState('')
  useEffect(() => {
    if (!reviewing) return
    const timer = window.setTimeout(() => setAnnounced(summaryText), 1000)
    return () => window.clearTimeout(timer)
  }, [reviewing, summaryText])

  return (
    <Panel className="receipt-import" id="receipt-import">
      <div className="panel-heading"><h2 tabIndex={-1} ref={pagination.headingRef}>{t('receipt.title')}</h2></div>
      {!reviewing && (
        <div className="receipt-actions">
          <label className={`button button--primary file-button${busy ? ' is-disabled' : ''}`}>
            {t('receipt.take_photo')}
            <input type="file" accept="image/*" capture="environment" disabled={busy} onChange={(event) => void chooseFile(event)} />
          </label>
          <label className={`button button--secondary file-button${busy ? ' is-disabled' : ''}`}>
            {t('receipt.gallery')}
            <input type="file" accept="image/*" disabled={busy} onChange={(event) => void chooseFile(event)} />
          </label>
        </div>
      )}
      {phase.name === 'reading' && <Message>{t('receipt.reading')}</Message>}
      {phase.name === 'consulting' && <Message>{t('receipt.consulting')}</Message>}
      {phase.name === 'failed' && (
        <div className="receipt-failure">
          <Message tone="error">{phase.kind === 'error' ? phase.message : t(failureText[phase.kind])}</Message>
          <div className="form-actions">
            {phase.kind === 'lookup' && phase.qr && <Button type="button" variant="secondary" disabled={busy}
              onClick={() => void retry(phase.qr!)}>{t('receipt.try_again')}</Button>}
            <Button type="button" variant="secondary" disabled={busy} onClick={() => { reset(); onManual() }}>{t('receipt.manual')}</Button>
          </div>
        </div>
      )}
      {reviewing && (
        <form className="form receipt-review" onSubmit={(event) => { event.preventDefault(); void confirm() }}>
          <p className="subtitle">{t('receipt.review_intro', { name: phase.draft.issuerName })}</p>
          <p className="receipt-summary">{summaryText}</p>
          <div className="receipt-total" data-testid="receipt-total">
            <p>{t(phase.draft.totalSource === 'receipt' ? 'receipt.total_receipt' : 'receipt.total_items', { value: formatCents(receiptCents) })}</p>
            {undetailedCents !== 0 && (
              <p>{t(undetailedCents > 0 ? 'receipt.undetailed' : 'receipt.discount', { value: formatCents(Math.abs(undetailedCents)) })}</p>
            )}
          </div>
          <span className="visually-hidden" role="status" aria-live="polite" data-testid="receipt-summary-status">{announced}</span>
          {phase.draft.alreadyImported && <Message tone="warning">{t('receipt.already_imported')}</Message>}
          {phase.draft.completable && (
            <Button type="button" variant="secondary" disabled={busy} onClick={() => void saveReceiptTotal()}>{t('receipt.save_total')}</Button>
          )}
          <Field label={t('receipt.date')} type="date" value={date} aria-invalid={attempted && !validPurchaseDate(date)}
            onChange={(event) => setDate(event.target.value)} />
          <label className="field"><span>{t('receipt.store')}</span>
            <select value={storeRef} aria-invalid={attempted && storeRef === ''} onChange={(event) => selectStore(event.target.value)}>
              <option value="">{t('receipt.select_store')}</option>
              {stores.map((store) => <option key={store.id} value={`s:${store.id}`}>{disambiguate(stores, store)}</option>)}
              {newStoreName !== null && <option value="new">{t('receipt.new_suffix', { name: newStoreName })}</option>}
              <option value={CREATE}>{t('receipt.create_store_option')}</option>
            </select>
          </label>
          {storeForm && (
            <div className="receipt-inline-form">
              <Field label={t('receipt.new_store_name')} value={storeForm.name}
                onChange={(event) => setStoreForm({ ...storeForm, name: event.target.value, error: null })} />
              {storeForm.error && <Message tone="error">{storeForm.error}</Message>}
              <div className="form-actions">
                <Button type="button" onClick={saveStore}>{t('receipt.create_store')}</Button>
                <Button type="button" variant="secondary" onClick={() => setStoreForm(null)}>{t('receipt.cancel_store')}</Button>
              </div>
            </div>
          )}
          {lines.length === 0 && <Message tone="error">{t('receipt.all_removed')}</Message>}
          {lines.length > 0 && <Field label={t('receipt.search')} type="search" value={query}
            onChange={(event) => changeQuery(event.target.value)} />}
          {autoProducts.length > 0 && (
            <Button type="button" variant="secondary" className="receipt-bulk-toggle" aria-expanded={bulkOpen} aria-controls="receipt-bulk"
              onClick={() => setBulkOpen(!bulkOpen)}>
              <span aria-hidden="true">{bulkOpen ? '▾' : '▸'}</span>
              {[t('receipt.bulk_toggle'), ...(bulkOpen ? [] : [
                ...(selectedCount > 0 ? [t('receipt.bulk_state_selected', { count: selectedCount })] : []),
                ...(onlyOther ? [t('receipt.bulk_state_filtering')] : []),
              ])].join(' · ')}
            </Button>
          )}
          {autoProducts.length > 0 && bulkOpen && (
            <div className="receipt-inline-form receipt-bulk" id="receipt-bulk">
              <label className="receipt-toggle">
                <input type="checkbox" checked={onlyOther} disabled={busy} onChange={(event) => changeFilter(event.target.checked)} />
                {t('receipt.only_other')}
              </label>
              {filtering && <span className="receipt-reference">{t('receipt.showing', { shown: visibleCount, total: lines.length })}</span>}
              <div className="form-actions">
                <Button type="button" variant="secondary" disabled={busy} onClick={() => setSelected(new Set(shownAutos.map((product) => product.key)))}>
                  {t('receipt.select_all')}
                </Button>
                <Button type="button" variant="secondary" disabled={busy} onClick={() => setSelected(new Set())}>{t('receipt.clear_selection')}</Button>
              </div>
              <span className="receipt-reference">{t('receipt.selected', { count: selectedCount })}</span>
              <CategorySelect label={t('receipt.bulk_category')} value={bulkCategory} onChange={setBulkCategory} />
              <label className="field"><span>{t('receipt.bulk_unit')}</span>
                <select value={bulkUnit} onChange={(event) => setBulkUnit(event.target.value)}>
                  <option value="">{t('receipt.select_unit')}</option>
                  {productUnits.map((unit) => <option key={unit} value={unit}>{unitLabel(unit)}</option>)}
                </select>
              </label>
              <Button type="button" disabled={busy || selectedCount === 0 || (bulkCategory === '' && bulkUnit === '')} onClick={applyBulk}>
                {t('receipt.apply_selected', { count: selectedCount })}
              </Button>
              {bulkNotice && <Message tone="warning">{bulkNotice}</Message>}
            </div>
          )}
          {visibleCount === 0 && lines.length > 0 && <Message>{onlyOther && query.trim() === '' ? t('receipt.no_items_other') : t('receipt.no_match')}</Message>}
          {lines.length > 0 && autoProducts.length === 0 && filtering && <span className="receipt-reference">{t('receipt.showing', { shown: visibleCount, total: lines.length })}</span>}
          {pagination.pageItems.map((line) => {
            const index = indexById.get(line.id)!
            const itemNumber = index + 1
            const quantityInvalid = (attempted || line.quantityInput !== '') && normalizePurchaseDecimal(line.quantityInput, 'quantity') === null
            const priceInvalid = (attempted || line.priceInput !== '') && normalizePurchaseDecimal(line.priceInput, 'price') === null
            const noEquivalence = line.productRef !== '' && equivalentUnit(line.unit) !== unitOf(line.productRef)
            const group = groupOf(line)
            const first = lines.findIndex((entry) => groupOf(entry) === group)
            const auto = autoProducts.find((product) => product.group === group)
            const similar = auto && first === index ? similarFor(line, auto.key) : []
            const open = openId === line.id
            const { reason } = reasonOf(line)
            const chosen = line.productRef.startsWith('p:') ? products.find((product) => product.id === line.productRef.slice(2)) : undefined
            const name = productNameOf(line.productRef) || line.description
            const rowUnit = unitOf(line.productRef) ?? line.unit
            const quantityText = line.quantityInput.trim() === '' ? '—' : `${line.quantityInput.trim()} ${unitLabel(rowUnit)}`
            const unitPriceValue = normalizePurchaseDecimal(line.priceInput, 'price')
            const priceText = line.priceInput.trim() === '' ? '—' : unitPriceValue === null ? line.priceInput.trim() : formatMoneyPrecise(Number(unitPriceValue))
            const stateText = reason === null ? t('receipt.ready') : t(reason)
            return (
              <div className="receipt-line" key={line.id} data-testid="receipt-line" data-line-id={line.id}>
                <button type="button" className="receipt-row" aria-expanded={open} aria-controls={`receipt-panel-${line.id}`}
                  aria-label={t('receipt.row_label', { n: itemNumber, name, state: stateText })} onClick={() => toggleOpen(line.id)}>
                  <span className="receipt-row__main">
                    {chosen && <ProductThumb category={chosen.category} />}
                    <span className="receipt-row__name"><span className="receipt-row__n">{itemNumber}</span> {name}</span>
                    <span className="receipt-row__values">
                      <span>{quantityText}</span>
                      <span>{priceText}</span>
                    </span>
                  </span>
                  <span className="receipt-row__meta">
                    {normalizeReceiptDescription(line.description) !== normalizeReceiptDescription(name)
                      && <span className="receipt-row__description">{line.description}</span>}
                    {line.source !== null && <span className="receipt-badge">{t(sourceBadge[line.source])}</span>}
                    {reason !== null ? <span className="receipt-badge receipt-badge--attention">{t(reason)}</span>
                      : <span className="receipt-row__ready">{t('receipt.ready')}</span>}
                  </span>
                </button>
                {open && (
                  <div className="receipt-panel" id={`receipt-panel-${line.id}`}>
                <span className="receipt-reference">
                  {t('receipt.reference', { quantity: receiptDecimalToInput(line.quantity), unit: unitLabel(line.unit), price: formatMoneyPrecise(Number(line.unitPrice)) })}
                </span>
                {first === index && (
                  <label className="receipt-toggle">
                    <input type="checkbox" checked={auto !== undefined} disabled={busy}
                      onChange={(event) => setMarked(line, event.target.checked)} />
                    {t('receipt.create_product')}
                  </label>
                )}
                {auto && first !== index && <span className="receipt-reference">{t('receipt.same_new', { n: first + 1 })}</span>}
                {auto && first === index && (
                  <div className="receipt-inline-form">
                    {bulkOpen && (
                      <label className="receipt-toggle">
                        <input type="checkbox" checked={selected.has(auto.key)} disabled={busy}
                          onChange={(event) => toggleSelected(auto.key, event.target.checked)} />
                        {t('receipt.select_item', { n: index + 1 })}
                      </label>
                    )}
                    <Field label={t('receipt.field_name')} aria-label={t('receipt.name_for_new', { n: itemNumber })} value={auto.name} aria-invalid={attempted && (!validLength(auto.name) || nameTaken(auto.key, auto.name))}
                      onChange={(event) => updateAuto(auto.key, { name: event.target.value })} />
                    {attempted && !validLength(auto.name) && <span className="field-error">{t('receipt.name_length')}</span>}
                    {attempted && validLength(auto.name) && nameTaken(auto.key, auto.name) && <span className="field-error">{t('receipt.name_taken')}</span>}
                    <CategorySelect label={t('receipt.field_category')} ariaLabel={t('receipt.category_for_new', { n: itemNumber })} value={auto.category}
                      invalid={attempted && !isProductCategory(auto.category)}
                      onChange={(category) => updateAuto(auto.key, { category })} />
                    {auto.fromAi && <span className="receipt-badge">{t(sourceBadge.ai)}</span>}
                    {auto.suggestedCategory !== null && auto.category === auto.suggestedCategory
                      && <span className="receipt-badge">{t('receipt.suggested_category')}</span>}
                    {auto.suggestedCategory === null && auto.category === 'other'
                      && <span className="receipt-badge">{t('receipt.category_unknown')}</span>}
                    <label className="field"><span>{t('receipt.field_unit')}</span>
                      <select value={auto.unit} aria-label={t('receipt.unit_for_new', { n: itemNumber })} aria-invalid={attempted && !isProductUnit(auto.unit)}
                        onChange={(event) => updateAuto(auto.key, { unit: event.target.value })}>
                        <option value="">{t('receipt.select_unit')}</option>
                        {productUnits.map((unit) => <option key={unit} value={unit}>{unitLabel(unit)}</option>)}
                      </select>
                    </label>
                    {similar.length > 0 && (
                      <div className="receipt-similar">
                        <span>{t('receipt.similar')}</span>
                        {similar.map((candidate) => (
                          <Button key={candidate.ref} type="button" variant="secondary" disabled={busy}
                            onClick={() => applySimilar(line, candidate.ref)}>
                            {t(candidate.kind === 'new' ? 'receipt.use_similar_new' : 'receipt.use_similar', { description: describe(candidate.name, candidate.category, candidate.unit) })}
                          </Button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
                {!auto && (
                  <div className="receipt-product-search">
                    <ProductSearchBox label={t('receipt.field_product')} ariaLabel={t('receipt.product', { n: itemNumber })} options={searchOptions} value={line.productRef}
                      invalid={attempted && unitOf(line.productRef) === null}
                      onSelect={(option) => selectProduct(line, option.value)}
                      onClear={() => selectProduct(line, '')}
                      extraAction={<Button type="button" variant="secondary" disabled={busy} onClick={() => selectProduct(line, CREATE)}>
                        {t('receipt.create_with_other')}
                      </Button>} />
                  </div>
                )}
                {productForm?.line === line.id && (
                  <div className="receipt-inline-form">
                    <Field label={t('receipt.new_product_name')} value={productForm.name}
                      onChange={(event) => setProductForm({ ...productForm, name: event.target.value, error: null })} />
                    <CategorySelect label={t('receipt.new_product_category')} value={productForm.category}
                      onChange={(category) => setProductForm({ ...productForm, category, error: null })} />
                    <label className="field"><span>{t('receipt.new_product_unit')}</span>
                      <select value={productForm.unit} onChange={(event) => setProductForm({ ...productForm, unit: event.target.value, error: null })}>
                        <option value="">{t('receipt.select_unit')}</option>
                        {productUnits.map((unit) => <option key={unit} value={unit}>{unitLabel(unit)}</option>)}
                      </select>
                    </label>
                    {productForm.error && <Message tone="error">{productForm.error}</Message>}
                    <div className="form-actions">
                      <Button type="button" onClick={saveProduct}>{t('receipt.create_product_button')}</Button>
                      <Button type="button" variant="secondary" onClick={() => setProductForm(null)}>{t('receipt.cancel_product')}</Button>
                    </div>
                  </div>
                )}
                {noEquivalence && <Message>{t('receipt.unit_differs', { unit: unitLabel(line.unit) })}</Message>}
                <Field label={t('receipt.field_quantity')} aria-label={t('receipt.quantity', { n: itemNumber })} inputMode="decimal" value={line.quantityInput} aria-invalid={quantityInvalid}
                  onChange={(event) => changeLine(line.id, { quantityInput: event.target.value })} />
                {quantityInvalid && <span className="field-error">{t('receipt.quantity_hint')}</span>}
                <Field label={t('receipt.field_price')} aria-label={t('receipt.unit_price', { n: itemNumber })} inputMode="decimal" value={line.priceInput} aria-invalid={priceInvalid}
                  onChange={(event) => changeLine(line.id, { priceInput: event.target.value })} />
                {priceInvalid && <span className="field-error">{t('receipt.price_hint')}</span>}
                <Button type="button" variant="secondary" disabled={busy}
                  onClick={() => removeLine(line.id)}>{t('receipt.remove_item', { n: itemNumber })}</Button>
                  </div>
                )}
              </div>
            )
          })}
          <Pagination pagination={pagination} showTotal={filtering} />
          {uncertain && <Message tone="warning">{t('receipt.uncertain')}</Message>}
          <div className="form-actions receipt-confirm">
            <Button type="submit" disabled={busy || lines.length === 0}>{t('receipt.confirm')}</Button>
            <Button type="button" variant="secondary" disabled={busy} onClick={() => { reset(); setNotice(null) }}>{t('receipt.cancel_import')}</Button>
          </div>
        </form>
      )}
      {notice && <Message tone={notice.tone}>{notice.text}</Message>}
    </Panel>
  )
}
