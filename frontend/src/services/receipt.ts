import { isProductCategory, isProductUnit, type Product, type ProductUnit } from '../types/product'
import type { AiSuggestion, ReceiptDraft, ReceiptDraftItem, ReceiptDraftResult } from '../types/receipt'
import { sessionStatus } from './auth'
import { translate, type TranslationKey } from '../i18n/translate'
import { normalizePurchaseDecimal } from './purchase'
import { itemCents } from './insights'

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const record = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null
const MAX_SIDE = 2000

/** Unidade do produto inferida do código do cupom (Feature 035, Q1 e Q2). Total: código desconhecido vira "unidade". Sem conversão. */
const unitByReceiptCode: Record<string, ProductUnit> = {
  KG: 'quilograma', KGS: 'quilograma',
  G: 'grama', GR: 'grama',
  L: 'litro', LT: 'litro', LTS: 'litro',
  ML: 'mililitro',
}

export function equivalentUnit(receiptUnit: string): ProductUnit {
  return unitByReceiptCode[receiptUnit.trim().toUpperCase()] ?? 'unidade'
}

/** Valor exato do cupom ("1.2345") no formato de entrada da Feature 014 ("1,2345"), sem arredondar. */
export function receiptDecimalToInput(value: string): string {
  return value.replace('.', ',')
}

/**
 * Feature 087: total do item (quantidade x preço unitário do cupom) com 2 casas e vírgula decimal, para a linha cuja
 * unidade difere da do produto. Conta exata em inteiros, arredondando metade para cima; valor inválido devolve nulo.
 */
export function receiptItemTotalInput(quantity: string, unitPrice: string): string | null {
  const parts = [quantity, unitPrice].map((value) => /^([0-9]+)(?:\.([0-9]+))?$/.exec(value))
  if (parts.some((match) => match === null)) return null
  const scale = parts.reduce((sum, match) => sum + (match![2]?.length ?? 0), 0)
  const product = parts.reduce((total, match) => total * BigInt(match![1] + (match![2] ?? '')), BigInt(1))
  const divisor = BigInt(10) ** BigInt(Math.max(scale - 2, 0))
  const cents = scale >= 2 ? (product * BigInt(2) + divisor) / (divisor * BigInt(2)) : product * BigInt(10) ** BigInt(2 - scale)
  const digits = cents.toString().padStart(3, '0')
  return `${digits.slice(0, -2)},${digits.slice(-2)}`
}

/** Mesma normalização do backend para a descrição usada na associação com produtos. */
export function normalizeReceiptDescription(value: string): string {
  return value.replace(/[\s\u00a0\u2007\u202f\ufeff]+/gu, ' ').trim().toUpperCase()
}

let readerReady: Promise<typeof import('zxing-wasm/reader')> | null = null

/** Carrega o leitor sob demanda; o .wasm é servido pela própria origem, não pelo CDN da biblioteca. */
function reader() {
  if (!readerReady) {
    readerReady = Promise.all([
      import('zxing-wasm/reader'),
      import('zxing-wasm/reader/zxing_reader.wasm?url'),
    ]).then(([module, wasm]) => {
      module.prepareZXingModule({
        overrides: { locateFile: (path: string, prefix: string) => path.endsWith('.wasm') ? wasm.default : prefix + path },
      })
      return module
    })
  }
  return readerReady
}

async function downscaled(file: Blob): Promise<ImageData | null> {
  try {
    const bitmap = await createImageBitmap(file)
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    const context = canvas.getContext('2d')
    if (!context) return null
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    bitmap.close()
    return context.getImageData(0, 0, canvas.width, canvas.height)
  } catch {
    return null
  }
}

/** Lê o QR da foto no navegador: primeiro reduzida, depois na resolução original. A imagem não sai do aparelho. */
export async function readReceiptQr(file: Blob): Promise<string | null> {
  try {
    const { readBarcodes } = await reader()
    // tryDenoise fecha as falhas da impressão térmica (furos e riscos nos módulos), comuns em cupons amassados.
    const options = { formats: ['QRCode' as const], tryHarder: true, tryDenoise: true, maxNumberOfSymbols: 1 }
    const small = await downscaled(file)
    for (const input of small ? [small, file] : [file]) {
      const found = (await readBarcodes(input, options)).find((result) => result.isValid && result.text)
      if (found) return found.text
    }
  } catch {
    // Falha de decodificação é tratada como QR não lido.
  }
  return null
}

function isDecimal(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9]+(?:\.[0-9]+)?$/.test(value)
}

function isSuggestedProduct(value: unknown): value is Product | null {
  return value === null || (record(value) && typeof value.id === 'string' && uuid.test(value.id)
    && typeof value.name === 'string' && typeof value.category === 'string'
    && typeof value.unit === 'string' && isProductUnit(value.unit))
}

const matchSources: readonly string[] = ['description', 'gtin', 'similarity', 'ai']

/** Feature 037: nome de 2 a 50 caracteres sem espaços nas pontas e categoria da lista (exceto "other") ou nula. */
function isAiSuggestion(value: unknown): value is AiSuggestion | null {
  if (value === null) return true
  if (!record(value) || typeof value.name !== 'string' || value.name !== value.name.trim()) return false
  const length = [...value.name].length
  if (length < 2 || length > 50) return false
  return value.category === null || (typeof value.category === 'string' && value.category !== 'other' && isProductCategory(value.category))
}

/** Campos da 036 ausentes valem nulo; valores fora do contrato invalidam o rascunho. */
function isDraftItem(value: unknown): value is ReceiptDraftItem {
  if (!record(value) || typeof value.description !== 'string' || value.description.trim() === ''
    || !isDecimal(value.quantity) || typeof value.unit !== 'string' || !isDecimal(value.unitPrice)
    || !isSuggestedProduct(value.suggestedProduct)) return false
  const gtin = value.gtin ?? null
  const source = value.matchSource ?? null
  if (gtin !== null && (typeof gtin !== 'string' || !/^[0-9]{14}$/.test(gtin))) return false
  if (source !== null && (typeof source !== 'string' || !matchSources.includes(source))) return false
  if (source !== null && value.suggestedProduct === null) return false
  const ai = value.aiSuggestion ?? null
  if (!isAiSuggestion(ai) || (ai !== null && value.suggestedProduct !== null)) return false
  // Feature 087: campos ausentes valem nulo; nome fora de 2 a 50 caracteres ou categoria diferente de meat_seafood invalida.
  const genericName = value.genericName ?? null
  if (genericName !== null && (typeof genericName !== 'string' || [...genericName].length < 2 || [...genericName].length > 50)) return false
  const genericCategory = value.genericCategory ?? null
  if (genericCategory !== null && genericCategory !== 'meat_seafood') return false
  value.gtin = gtin
  value.matchSource = source
  value.aiSuggestion = ai
  value.genericName = genericName
  value.genericCategory = genericCategory
  return true
}

function isSuggestedStore(value: unknown): boolean {
  return value === null || (record(value) && typeof value.id === 'string' && uuid.test(value.id) && typeof value.name === 'string')
}

/** Soma dos itens lidos em centavos, cada item arredondado (meio para cima), como o backend. */
function itemsTotal(items: ReceiptDraftItem[]): string {
  const cents = items.reduce((sum, item) => sum + itemCents(item.quantity, item.unitPrice), 0)
  return `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, '0')}`
}

function isDraft(value: unknown): value is ReceiptDraft {
  const valid = isDraftShape(value)
  if (!valid || !record(value)) return false
  if (value.suggestedStore === undefined) value.suggestedStore = null
  if (!isSuggestedStore(value.suggestedStore)) return false
  // Feature 089: rascunho sem o total vale a soma dos itens (compatível com respostas antigas).
  if (value.receiptTotal === undefined) value.receiptTotal = itemsTotal(value.items as ReceiptDraftItem[])
  if (value.totalSource === undefined) value.totalSource = 'items'
  if (value.completable === undefined) value.completable = false
  return typeof value.receiptTotal === 'string' && /^[0-9]{1,8}\.[0-9]{2}$/.test(value.receiptTotal)
    && (value.totalSource === 'receipt' || value.totalSource === 'items') && typeof value.completable === 'boolean'
}

function isDraftShape(value: unknown): boolean {
  return record(value) && typeof value.accessKey === 'string' && /^[0-9]{44}$/.test(value.accessKey)
    && typeof value.issueDate === 'string' && /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(value.issueDate)
    && typeof value.issuerName === 'string' && typeof value.alreadyImported === 'boolean'
    && Array.isArray(value.items) && value.items.length > 0 && value.items.every(isDraftItem)
}

export async function requestReceiptDraft(qrCode: string): Promise<ReceiptDraftResult> {
  try {
    const response = await fetch('/families/me/receipt-imports', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ qrCode }),
    })
    if (response.status === 422) return { ok: false, kind: 'unsupported', message: translate('receipt.svc_unsupported') }
    if (response.status === 502) return { ok: false, kind: 'lookup', message: translate('receipt.svc_lookup') }
    if (response.status === 401) return { ok: false, kind: 'error', message: translate('family.please_sign_in'), authExpired: true }
    if (response.status === 403) {
      const session = await sessionStatus()
      if (session === 'expired') return { ok: false, kind: 'error', message: translate('family.please_sign_in'), authExpired: true }
      return { ok: false, kind: 'error', message: translate('receipt.svc_access') }
    }
    if (response.status === 409) return { ok: false, kind: 'error', message: translate('catalog.family_missing') }
    if (!response.ok) return { ok: false, kind: 'lookup', message: translate('receipt.svc_lookup') }
    const value: unknown = await response.json()
    if (isDraft(value)) return { ok: true, draft: value }
    return { ok: false, kind: 'lookup', message: translate('receipt.svc_lookup') }
  } catch {
    return { ok: false, kind: 'lookup', message: translate('receipt.svc_lookup') }
  }
}

export type PendingReasonKey = Extract<TranslationKey,
  'receipt.reason_no_product' | 'receipt.reason_values' | 'receipt.reason_name' | 'receipt.reason_unit' | 'receipt.reason_category'>

export type PendingLine = { productRef: string; quantityInput: string; priceInput: string; unit: string }

/** Produto novo automático do grupo da linha, só quando a linha é a dona do grupo (primeira do grupo). */
export type OwnedAuto = { key: string; name: string; category: string; unit: string }

export type PendingContext = {
  /** Unidade do produto ligado à referência; nula quando não há produto. */
  unitOf: (ref: string) => ProductUnit | null
  /** Produto novo automático cuja linha dona é esta; nulo nas demais linhas do grupo e sem produto novo. */
  ownedAuto: OwnedAuto | null
  /** Nome repetido (família ou outro produto novo da compra). */
  nameTaken: (key: string, name: string) => boolean
}

function validNameLength(value: string): boolean {
  const length = [...value.trim()].length
  return length >= 2 && length <= 50
}

/**
 * Feature 080, Solutions: motivo da pendência da linha, na ordem fixa. Os três primeiros bloqueiam a confirmação;
 * unidade sem equivalência e categoria "Outros" só destacam.
 */
export function pendingReason(line: PendingLine, ctx: PendingContext): { reason: PendingReasonKey | null; blocking: boolean } {
  const unit = ctx.unitOf(line.productRef)
  if (unit === null) return { reason: 'receipt.reason_no_product', blocking: true }
  if (normalizePurchaseDecimal(line.quantityInput, 'quantity') === null || normalizePurchaseDecimal(line.priceInput, 'price') === null) {
    return { reason: 'receipt.reason_values', blocking: true }
  }
  const auto = ctx.ownedAuto
  if (auto && (!validNameLength(auto.name) || !isProductCategory(auto.category) || !isProductUnit(auto.unit)
    || ctx.nameTaken(auto.key, auto.name))) return { reason: 'receipt.reason_name', blocking: true }
  if (equivalentUnit(line.unit) !== unit) return { reason: 'receipt.reason_unit', blocking: false }
  if (auto && auto.category === 'other') return { reason: 'receipt.reason_category', blocking: false }
  return { reason: null, blocking: false }
}
