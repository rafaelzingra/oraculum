export type Family = {
  id: string
  name: string
}

export type FamilyResult = {
  ok: boolean
  message: string
  family?: Family
  authExpired?: boolean
}
