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
  /** Feature 077: falhou por rede ou demora (diferente de 401 ou 403). */
  unreachable?: boolean
  /** Feature 077: o servidor respondeu 401 ou 403. */
  authExpired?: boolean
}
