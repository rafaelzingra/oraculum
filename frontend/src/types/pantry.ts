export type PantryStatus = 'in_stock' | 'running_low' | 'out_of_stock'
export type PantryAction = 'ran_out' | 'still_have'
export type PantryItem = {
  productId: string
  name: string
  category: string
  unit: string
  status: PantryStatus
  adjusted: boolean
  lastPurchaseDate: string
  photoUrl?: string | null
  photoPending?: boolean
}
