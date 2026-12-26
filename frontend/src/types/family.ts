export type Family = {
  id: string
  name: string
}

export type FamilyResult = {
  ok: boolean
  message: string
  family?: Family
  authExpired?: boolean
  /** Feature 077: falhou por rede ou demora, sem resposta do servidor. */
  unreachable?: boolean
}
