import { nameKey, suggestCategory } from '../services/receiptSuggestions'
import type { SearchOption } from './productSearch'

const MIN_NAME = 2
const MAX_NAME = 50

/** Feature 088: o nome digitado pode virar produto novo (2 a 50 caracteres e nenhum produto com a mesma chave de nome). */
export function canQuickAdd(typed: string, options: SearchOption[]): boolean {
  const name = typed.trim()
  const length = [...name].length
  if (length < MIN_NAME || length > MAX_NAME) return false
  const key = nameKey(name)
  return !options.some((option) => nameKey(option.name) === key)
}

/** Categoria de partida do produto criado pelo nome: a do dicionário da 034, senão "other". */
export function initialCategory(name: string): string {
  return suggestCategory(name, []) ?? 'other'
}
