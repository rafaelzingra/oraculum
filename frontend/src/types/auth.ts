export type AuthUser = {
  id: string
  email: string
  /** Feature 044: idioma da conta; respostas antigas podem não trazer. */
  language?: string
}

export type AuthResult = {
  ok: boolean
  message: string
  user?: AuthUser
}
