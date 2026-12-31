import { translate, type TranslationKey } from '../i18n/translate'

export const productUnits = ['unidade', 'grama', 'quilograma', 'mililitro', 'litro'] as const
export type ProductUnit = typeof productUnits[number]

export type Product = {
  id: string
  name: string
  category: string
  unit: ProductUnit
  /** Feature 088: criado só pelo nome; a unidade e a categoria ainda não foram confirmadas. */
  provisional?: boolean
}

export function isProductUnit(value: string): value is ProductUnit {
  return productUnits.some((unit) => unit === value)
}

/** Feature 083: rótulo curto da unidade (g, kg, ml, L, un.); o valor gravado não muda e uma unidade desconhecida volta como veio. */
export function unitLabel(unit: string): string {
  return isProductUnit(unit) ? translate(`unit.${unit}`) : unit
}

/** Feature 019, Grill Q1: o backend guarda o código; a tela mostra o rótulo do idioma atual (Feature 044). Other fica por último. */
export const productCategories = [
  { code: 'produce', labelKey: 'category.produce' },
  { code: 'meat_seafood', labelKey: 'category.meat_seafood' },
  { code: 'dairy_eggs_deli', labelKey: 'category.dairy_eggs_deli' },
  { code: 'bakery', labelKey: 'category.bakery' },
  { code: 'pantry_staples', labelKey: 'category.pantry_staples' },
  { code: 'beverages', labelKey: 'category.beverages' },
  { code: 'frozen', labelKey: 'category.frozen' },
  { code: 'snacks_sweets', labelKey: 'category.snacks_sweets' },
  { code: 'cleaning', labelKey: 'category.cleaning' },
  { code: 'personal_care', labelKey: 'category.personal_care' },
  { code: 'baby', labelKey: 'category.baby' },
  { code: 'pet', labelKey: 'category.pet' },
  { code: 'other', labelKey: 'category.other' },
] as const satisfies readonly { code: string; labelKey: TranslationKey }[]
export type ProductCategory = typeof productCategories[number]['code']

export function isProductCategory(value: string): value is ProductCategory {
  return productCategories.some((category) => category.code === value)
}

/** Rótulo da categoria; um código desconhecido aparece como veio, sem quebrar a tela. */
export function categoryLabel(code: string): string {
  const found = productCategories.find((category) => category.code === code)
  return found ? translate(found.labelKey) : code
}

/** Feature 041, Grill Q8: ícone de cada categoria de cada produto. */
const categoryEmojis: Record<string, string> = {
  produce: '🥬',
  meat_seafood: '🥩',
  dairy_eggs_deli: '🧀',
  bakery: '🍞',
  pantry_staples: '🍚',
  beverages: '🥤',
  frozen: '🧊',
  snacks_sweets: '🍪',
  cleaning: '🧽',
  personal_care: '🧴',
  baby: '🍼',
  pet: '🐾',
  other: '🛒',
}

export function categoryEmoji(code: string): string {
  return categoryEmojis[code] ?? categoryEmojis.other
}
