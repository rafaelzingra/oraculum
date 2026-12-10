export const productUnits = ['unidade', 'grama', 'quilograma', 'mililitro', 'litro'] as const
export type ProductUnit = typeof productUnits[number]

export type Product = {
  id: string
  name: string
  category: string
  unit: ProductUnit
}

export function isProductUnit(value: string): value is ProductUnit {
  return productUnits.some((unit) => unit === value)
}
