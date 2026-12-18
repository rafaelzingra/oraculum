export type FamilyMember = {
  id: string
  name: string
  responsible: boolean
  primary: boolean
  birthDate?: string | null
}

export type FamilyMemberResult = {
  ok: boolean
  message: string
  member?: FamilyMember
}
