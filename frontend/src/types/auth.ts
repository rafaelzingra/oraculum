export type AuthUser = {
  id: string
  email: string
}

export type AuthResult = {
  ok: boolean
  message: string
  user?: AuthUser
}
