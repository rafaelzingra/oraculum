export type ShoppingSection = 'menu' | 'list' | 'receipt' | 'products' | 'manual' | 'history'

const sections: Record<string, ShoppingSection> = {
  list: 'list',
  receipt: 'receipt',
  products: 'products',
  manual: 'manual',
  history: 'history',
}

/** Feature 038: seção de Shopping indicada pelo hash; `null` quando o hash não é de Shopping. Valor desconhecido mostra o menu. */
export function shoppingRoute(hash: string): ShoppingSection | null {
  if (hash === '#shopping-list') return 'menu'
  if (!hash.startsWith('#shopping-list/')) return null
  return Object.hasOwn(sections, hash.slice('#shopping-list/'.length)) ? sections[hash.slice('#shopping-list/'.length)] : 'menu'
}

/** `pushState` não emite `hashchange`: este helper muda o endereço e avisa quem escuta. */
export function navigateHash(hash: string) {
  if (window.location.hash === hash) return
  window.history.pushState(null, '', hash)
  window.dispatchEvent(new HashChangeEvent('hashchange'))
}
