import type { Product } from './product'

export type PantryEntryInput = { productId: string; quantity: string }
export type PantryEntry = { id: string; quantity: string; recordedAt: string }
export type PantryProduct = Product & { registeredTotal: string; entries: PantryEntry[] }
export type CreatedPantryEntry = { id: string; product: Product; quantity: string; recordedAt: string }
