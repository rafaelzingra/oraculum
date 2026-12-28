import { categoryLabel, unitLabel, type Product } from './types/product'
import type { Purchase } from './types/purchase'
import { formatPurchaseTotal } from './services/purchase'
import { translate } from './i18n/translate'
import { formatDate } from './i18n/format'

/** "Nome — Categoria — unidade": o que a pessoa entende, sem ID (Feature 039, Q10). */
export function productLabel(product: Pick<Product, 'name' | 'category' | 'unit'>): string {
  return `${product.name} — ${categoryLabel(product.category)} — ${unitLabel(product.unit)}`
}

/** "data — mercado — total" para distinguir compras sem mostrar ID. */
export function purchaseLabel(purchase: Pick<Purchase, 'date' | 'store' | 'total'>): string {
  return `${formatDate(purchase.date)} — ${purchase.store.name} — ${formatPurchaseTotal(purchase.total)}`
}

/** "Nome (i de n)" só quando o nome se repete na lista; caso contrário, o próprio nome. */
export function disambiguate<T extends { name: string }>(items: readonly T[], item: T): string {
  const same = items.filter((other) => other.name === item.name)
  if (same.length < 2) return item.name
  return translate('family.disambiguate', { name: item.name, index: same.indexOf(item) + 1, total: same.length })
}
