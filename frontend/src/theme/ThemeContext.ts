import { createContext, useContext } from 'react'
import type { Theme } from './theme'

export type ThemeValue = {
  theme: Theme
  toggleTheme: () => void
}

export const ThemeContext = createContext<ThemeValue | null>(null)

export function useTheme(): ThemeValue {
  const value = useContext(ThemeContext)
  if (!value) throw new Error('useTheme precisa de ThemeProvider.')
  return value
}
