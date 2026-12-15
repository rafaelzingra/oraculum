export const productUnits = ['unidade', 'grama', 'quilograma', 'mililitro', 'litro'] as const
export type ProductUnit = typeof productUnits[number]

export type Product = {
  id: string
  name: string
  category: string
  unit: ProductUnit
  /** Feature 041: foto do produto (Pixabay); ausente em respostas antigas. */
  photoUrl?: string | null
  photoPending?: boolean
  photographer?: string | null
  photographerUrl?: string | null
}

export function isProductUnit(value: string): value is ProductUnit {
  return productUnits.some((unit) => unit === value)
}

/** Feature 019, Grill Q1: o backend guarda o código; a tela mostra o rótulo. Other fica por último. */
export const productCategories = [
  { code: 'produce', label: 'Produce' },
  { code: 'meat_seafood', label: 'Meat & Seafood' },
  { code: 'dairy_eggs_deli', label: 'Dairy, Eggs & Deli' },
  { code: 'bakery', label: 'Bakery' },
  { code: 'pantry_staples', label: 'Pantry Staples' },
  { code: 'beverages', label: 'Beverages' },
  { code: 'frozen', label: 'Frozen' },
  { code: 'snacks_sweets', label: 'Snacks & Sweets' },
  { code: 'cleaning', label: 'Cleaning' },
  { code: 'personal_care', label: 'Personal Care' },
  { code: 'baby', label: 'Baby' },
  { code: 'pet', label: 'Pet' },
  { code: 'other', label: 'Other' },
] as const
export type ProductCategory = typeof productCategories[number]['code']

export function isProductCategory(value: string): value is ProductCategory {
  return productCategories.some((category) => category.code === value)
}

/** Rótulo da categoria; um código desconhecido aparece como veio, sem quebrar a tela. */
export function categoryLabel(code: string): string {
  return productCategories.find((category) => category.code === code)?.label ?? code
}

/** Feature 041, Grill Q8: ícone de cada categoria quando o produto não tem foto. */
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
