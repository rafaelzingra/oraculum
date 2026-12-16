export type Theme = 'light' | 'dark'

export const THEME_KEY = 'oraculum.theme'

/** Lê a escolha guardada; ausente, inválida ou storage bloqueado vale claro. */
export function readStoredTheme(): Theme {
  try {
    return window.localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light'
  } catch {
    return 'light'
  }
}

export function storeTheme(theme: Theme): void {
  try {
    window.localStorage.setItem(THEME_KEY, theme)
  } catch {
    // Sem storage, o tema vale só na sessão.
  }
}

export function applyTheme(theme: Theme): void {
  document.documentElement.setAttribute('data-theme', theme)
}

/** Tema já aplicado pelo script do index.html; cai na leitura do storage. */
export function appliedTheme(): Theme {
  const attribute = document.documentElement.getAttribute('data-theme')
  return attribute === 'dark' || attribute === 'light' ? attribute : readStoredTheme()
}
