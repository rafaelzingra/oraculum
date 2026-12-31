import { isProductUnit, type Product } from '../types/product'
import type { ImportedPurchaseInput, Purchase, PurchaseInput } from '../types/purchase'
import type { Store } from '../types/store'
import { sessionStatus } from './auth'
import { catalogMutation } from './catalog'
import { mutate, type MutationResult } from './mutation'
import { translate } from '../i18n/translate'
import { formatMoney } from '../i18n/format'

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const record = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null

export function normalizePurchaseDecimal(value: string, field: 'quantity' | 'price'): string | null {
  const cleaned = value.replace(/^ +| +$/g, '')
  const scale = field === 'quantity' ? 3 : 2
  if (!new RegExp(`^[0-9]+(?:,[0-9]{1,${scale}})?$`).test(cleaned)) return null
  const [whole, fraction = ''] = cleaned.split(',')
  const canonical = whole.replace(/^0+(?=\d)/, '')
  if (canonical.length > 6) return null
  if (field === 'quantity' && /^0+$/.test(canonical) && (!fraction || /^0+$/.test(fraction))) return null
  return cleaned.replace(',', '.')
}

function validDate(value: string): boolean {
  if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  if (year < 1 || month < 1 || month > 12 || day < 1) return false
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0)
  return day <= [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1]
}

function validResponseDecimal(value: unknown, field: 'quantity' | 'price'): boolean {
  return typeof value === 'string' && /^[0-9]+(?:\.[0-9]+)?$/.test(value)
    && normalizePurchaseDecimal(value.replace('.', ','), field) !== null
}

const signedMoney = /^-?[0-9]+\.[0-9]{2}$/

function isPurchase(value: unknown): value is Purchase {
  // Feature 089: campos ausentes (resposta sem total da nota) valem nulo e "0.00".
  if (record(value)) {
    if (value.receiptTotal === undefined) value.receiptTotal = null
    if (value.undetailed === undefined) value.undetailed = '0.00'
    if ((value.receiptTotal !== null && (typeof value.receiptTotal !== 'string' || !/^[0-9]+\.[0-9]{2}$/.test(value.receiptTotal)))
      || typeof value.undetailed !== 'string' || !signedMoney.test(value.undetailed)) return false
  }
  if (!record(value) || typeof value.id !== 'string' || !uuid.test(value.id)
    || typeof value.date !== 'string' || !validDate(value.date)
    || !record(value.store) || typeof value.store.id !== 'string' || !uuid.test(value.store.id)
    || typeof value.store.name !== 'string' || !Array.isArray(value.items) || value.items.length === 0
    || value.itemCount !== value.items.length || typeof value.total !== 'string' || !/^[0-9]+\.[0-9]{2}$/.test(value.total)) return false
  return value.items.every((item: unknown) => record(item) && record(item.product)
    && typeof item.product.id === 'string' && uuid.test(item.product.id)
    && typeof item.product.name === 'string' && typeof item.product.category === 'string'
    && typeof item.product.unit === 'string' && isProductUnit(item.product.unit)
    && validResponseDecimal(item.quantity, 'quantity') && validResponseDecimal(item.unitPrice, 'price'))
}

function decimalKey(value: string): string {
  const [whole, fraction = ''] = value.split('.')
  return `${whole.replace(/^0+(?=\d)/, '')}.${fraction.replace(/0+$/, '')}`
}

export function purchaseMatches(purchase: Purchase, input: PurchaseInput): boolean {
  if (purchase.date !== input.date || purchase.store.id !== input.storeId || purchase.items.length !== input.items.length) return false
  const remaining = [...purchase.items]
  for (const item of input.items) {
    const index = remaining.findIndex((entry) => entry.product.id === item.productId
      && decimalKey(entry.quantity) === decimalKey(item.quantity)
      && decimalKey(entry.unitPrice) === decimalKey(item.unitPrice))
    if (index < 0) return false
    remaining.splice(index, 1)
  }
  return true
}

export async function listPurchases(): Promise<
  { ok: true; purchases: Purchase[] } | { ok: false; message: string; authExpired?: boolean }
> {
  try {
    const response = await fetch('/families/me/purchases')
    if (response.status === 401) return { ok: false, message: translate('family.please_sign_in'), authExpired: true }
    if (response.status === 403) {
      const session = await sessionStatus()
      if (session === 'expired') return { ok: false, message: translate('family.please_sign_in'), authExpired: true }
      return { ok: false, message: session === 'authenticated'
        ? translate('purchase.load_access') : translate('purchase.load_session') }
    }
    if (response.status === 409) return { ok: false, message: translate('catalog.family_missing') }
    if (!response.ok) return { ok: false, message: translate('purchase.load_failed') }
    const value: unknown = await response.json()
    if (Array.isArray(value) && value.every(isPurchase)) return { ok: true, purchases: value }
    return { ok: false, message: translate('purchase.invalid_response') }
  } catch {
    return { ok: false, message: translate('purchase.load_failed') }
  }
}

export async function createPurchase(input: PurchaseInput, products: Product[], stores: Store[]): Promise<MutationResult<Purchase>> {
  const result = await mutate('/families/me/purchases', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  }, (value): value is Purchase => isPurchase(value) && purchaseMatches(value, input)
    && stores.some((store) => store.id === value.store.id && store.name === value.store.name)
    && value.items.every((item) => products.some((product) => product.id === item.product.id
      && product.name === item.product.name && product.category === item.product.category && product.unit === item.product.unit)),
  translate('purchase.registered'), 201)
  if (result.outcome === 'unknown' && result.authExpired) {
    const session = await sessionStatus()
    if (session !== 'expired') return { outcome: 'unknown', authExpired: false, message: session === 'authenticated'
      ? translate('purchase.unknown_access') : translate('purchase.unknown_session') }
  }
  return result
}

/**
 * Confirma uma compra importada pelo mesmo endpoint da Feature 014. O sucesso só é confirmado quando a resposta
 * corresponde ao envio; produtos e estabelecimento novos são comparados por nome, categoria e unidade.
 */
export async function createImportedPurchase(input: ImportedPurchaseInput, products: Product[], stores: Store[]): Promise<MutationResult<Purchase>> {
  const result = await mutate('/families/me/purchases', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  }, (value): value is Purchase => isPurchase(value) && importedPurchaseMatches(value, input, products, stores),
  translate('purchase.registered'), 201)
  if (result.outcome === 'unknown' && result.authExpired) {
    const session = await sessionStatus()
    if (session !== 'expired') return { outcome: 'unknown', authExpired: false, message: session === 'authenticated'
      ? translate('purchase.unknown_access') : translate('purchase.unknown_session') }
  }
  return result
}

function importedPurchaseMatches(purchase: Purchase, input: ImportedPurchaseInput, products: Product[], stores: Store[]): boolean {
  if (purchase.date !== input.date || purchase.items.length !== input.items.length) return false
  if (input.storeId !== undefined) {
    if (!stores.some((store) => store.id === input.storeId && store.id === purchase.store.id && store.name === purchase.store.name)) return false
  } else if (!input.newStore || purchase.store.name !== input.newStore.name) {
    return false
  }
  const remaining = [...purchase.items]
  for (const item of input.items) {
    const expected = item.productId !== undefined
      ? products.find((product) => product.id === item.productId)
      : input.newProducts?.find((product) => product.key === item.newProductKey)
    if (!expected) return false
    const index = remaining.findIndex((entry) => (item.productId === undefined || entry.product.id === item.productId)
      && entry.product.name === expected.name && entry.product.category === expected.category
      && entry.product.unit === expected.unit
      && decimalKey(entry.quantity) === decimalKey(item.quantity)
      && decimalKey(entry.unitPrice) === decimalKey(item.unitPrice))
    if (index < 0) return false
    remaining.splice(index, 1)
  }
  return true
}

/** Mesma ordem do backend: data mais recente primeiro, depois identificação (Grill Q5). */
export function sortPurchases(purchases: Purchase[]): Purchase[] {
  return [...purchases].sort((a, b) => a.date === b.date ? (a.id < b.id ? -1 : a.id > b.id ? 1 : 0) : a.date < b.date ? 1 : -1)
}

/** Total do backend ("152.40") no formato do idioma da tela ("R$ 152,40" em pt, "R$ 152.40" em en). */
export function formatPurchaseTotal(total: string): string {
  return formatMoney(Number(total))
}

/** Sucesso só com resposta que corresponde ao envio, como no registro (Spec, US2 cenário 6). */
export function updatePurchase(id: string, input: PurchaseInput, products: Product[], stores: Store[]) {
  return catalogMutation(`/families/me/purchases/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  }, (value): value is Purchase => isPurchase(value) && value.id === id && purchaseMatches(value, input)
    && stores.some((store) => store.id === value.store.id && store.name === value.store.name)
    && value.items.every((item) => products.some((product) => product.id === item.product.id
      && product.name === item.product.name && product.category === item.product.category && product.unit === item.product.unit)))
}

/** Completa o total da nota de compra já importada, sem criar compra (Feature 089). */
export function completeReceiptTotal(accessKey: string, receiptTotal: string) {
  return catalogMutation(`/families/me/purchases/by-access-key/${accessKey}/receipt-total`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ receiptTotal }),
  }, (value): value is Purchase => isPurchase(value) && value.receiptTotal === receiptTotal)
}

export function deletePurchase(id: string) {
  return catalogMutation(`/families/me/purchases/${id}`, { method: 'DELETE' },
    (value): value is undefined => value === undefined)
}

export { validDate as validPurchaseDate }
