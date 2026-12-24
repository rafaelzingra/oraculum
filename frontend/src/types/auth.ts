export type AuthUser = {
  id: string
  email: string
  /** Feature 044: idioma da conta; respostas antigas podem não trazer. */
  language?: string
  /** Feature 052: só mostra o menu da administração; a autorização real é do backend. */
  admin?: boolean
}

export type AuthResult = {
  ok: boolean
  message: string
  user?: AuthUser
}
