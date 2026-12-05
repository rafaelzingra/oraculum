export type FamilyMember = {
  id: string
  name: string
  responsible: boolean
}

export type FamilyMemberResult = {
  ok: boolean
  message: string
  member?: FamilyMember
}
