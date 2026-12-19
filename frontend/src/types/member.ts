export const memberGenders = ['UNSPECIFIED', 'MALE', 'FEMALE'] as const
export type MemberGender = typeof memberGenders[number]

export type FamilyMember = {
  id: string
  name: string
  responsible: boolean
  primary: boolean
  birthDate?: string | null
  gender: MemberGender
}

export type FamilyMemberResult = {
  ok: boolean
  message: string
  member?: FamilyMember
}
