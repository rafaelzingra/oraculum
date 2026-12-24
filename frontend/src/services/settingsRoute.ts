export type SettingsTab = 'family' | 'products' | 'markets' | 'infrastructure'

export const settingsTabs: readonly SettingsTab[] = ['family', 'products', 'markets', 'infrastructure']

/** Endereço canônico de cada aba (067). */
export function settingsHash(tab: SettingsTab): string {
  return `#settings/${tab}`
}

/** `#settings`, `#settings/<aba>` e os endereços antigos `#family`, `#markets` e `#administracao` abrem Configurações. */
export function isSettingsHash(hash: string): boolean {
  const path = hash.split('?')[0]
  return path === '#settings' || path.startsWith('#settings/')
    || path === '#shopping-list/products'
    || path === '#family' || path === '#markets' || path === '#administracao'
}

/** Aba pedida pelo endereço; aba desconhecida e `#settings` valem Família. */
export function settingsTabFromHash(hash: string): SettingsTab {
  const path = hash.split('?')[0]
  switch (path) {
    case '#markets': return 'markets'
    case '#shopping-list/products': return 'products'
    case '#settings/products': return 'products'
    case '#administracao': return 'infrastructure'
    case '#settings/markets': return 'markets'
    case '#settings/infrastructure': return 'infrastructure'
    default: return 'family'
  }
}

export type SettingsResolution = {
  tab: SettingsTab
  /** Verdadeiro quando o endereço pode ser trocado pelo canônico da aba resolvida. */
  rewrite: boolean
}

/**
 * Resolve a aba exibida. Mercados e Produtos exigem família, mas enquanto a família carrega (ou falha ao carregar)
 * o endereço é mantido e a aba Família mostra o carregamento ou o erro. Infraestrutura depende só de admin.
 * Fora de Configurações a aba é Família e o endereço não é trocado.
 */
export function resolveSettingsTab(input: {
  hash: string
  hasFamily: boolean
  isAdmin: boolean
  familyLoading: boolean
  familyLoadError: boolean
}): SettingsResolution {
  if (!isSettingsHash(input.hash)) return { tab: 'family', rewrite: false }
  const requested = settingsTabFromHash(input.hash)
  if (requested === 'infrastructure') return { tab: input.isAdmin ? 'infrastructure' : 'family', rewrite: true }
  if (requested === 'markets' || requested === 'products') {
    if (input.familyLoading || input.familyLoadError) return { tab: 'family', rewrite: false }
    return { tab: input.hasFamily ? requested : 'family', rewrite: true }
  }
  return { tab: 'family', rewrite: true }
}
