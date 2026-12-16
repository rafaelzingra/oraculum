# Solutions: Feature 051 - Real Logout

**Feature Branch**: `spec/051-real-logout`

**Base**: [spec.md](spec.md) e [grill.md](grill.md) (Q1 a Q9).

## Objetivo

Encerrar a sessão no servidor com uma lista de tokens recusados no PostgreSQL, pedir a escolha de conta ao Google e descartar o estado do frontend. Sem biblioteca nova.

## Contrato de API

### `POST /auth/logout` (substitui `POST /auth/expire-cookie`, removida)

- Pública no `SecurityConfig` (precisa funcionar com token expirado); sem corpo.
- Lê o cookie `jwt`. Se o token é de sessão válido por assinatura e ainda não expirou, grava o `jti` na lista de encerradas. Em qualquer caso de sucesso apaga o cookie (`Max-Age=0`, mesmos atributos do login) e responde **204**.
- Cookie ausente, token expirado, inválido, de outra finalidade (`purpose`) ou já encerrado: **204** com cookie apagado, sem gravar nada (idempotente).
- Falha ao gravar no banco: **500** sem apagar o cookie (Q5); o frontend mostra `auth.sign_out_failed`.

### Validação de sessão (todas as rotas autenticadas)

`JwtAuthenticationFilter` passa a recusar (contexto limpo, tratado como não autenticado, como hoje) o token que: não tem `jti`, tem `jti` na lista de encerradas, ou cuja consulta ao banco falhou (Q3, Q6). As respostas continuam as de hoje para sem sessão (401 em `/auth/me`, demais rotas pelo `SecurityConfig`).

### Início do login com Google

`GET /auth/federated/google/start` passa a incluir `prompt=select_account` na URL de autorização (Q4). Nada mais muda no fluxo nem no callback.

## Decisões Técnicas

### Banco (migration V18, `backend/src/main/resources/db/migration`)

- `revoked_session (jti UUID PRIMARY KEY, expires_at TIMESTAMPTZ NOT NULL, revoked_at TIMESTAMPTZ NOT NULL DEFAULT now())` e índice em `expires_at` para a limpeza. Sem chave estrangeira: a linha vale pelo token, não pela conta.
- Gravação com `ON CONFLICT DO NOTHING`. Na mesma transação, `DELETE FROM revoked_session WHERE expires_at < now()` (Q8).
- Uso do número V18 conforme a ordem de entrada; se já estiver ocupado na implementação, o próximo livre.

### Token (`JwtService`)

- `generateToken` adiciona `id` (`jti`) aleatório (UUID) ao token de sessão. `parseToken` passa a exigir `jti` UUID válido, senão `JwtException`. Os tokens com `purpose` (state do calendário) não mudam.
- Novo método que devolve `jti` e expiração do token de sessão, usado pelo logout e pelo filtro. O repositório de sessões encerradas fica no pacote `auth` (`RevokedSessionRepository`: `revoke(jti, expiresAt)`, `isRevoked(jti)`), com JDBC como os demais.

### Frontend

- `services/auth.ts`: `signOut` chama `POST /auth/logout` e continua devolvendo `ok: false` com `auth.sign_out_failed` quando a resposta não é 2xx (sem texto novo).
- `App.tsx` (`handleExpire`): o `App` não desmonta, então o `useState` sobrevive; ao sair com sucesso, zerar: `user`, `family`, `productCatalog`, `activeView` (`family`), `email`, `password`, `message`, `familyName`, `editingFamily` (false), `editedFamilyName`, `familyMessage`, `familyLoading` (false), `familyLoadError`, `members`, `memberName`, `editingMember` (null), `editedMemberName`, `editedBirthDate`, `memberMessage`, `membersLoading` (false), `membersLoadError`, `membersMutating` (false). Estado novo no `App` entra nesta lista. As telas filhas usam `key={family.id}` e desmontam com `user` nulo; não há cache em módulo. Sem recarregar a página. Sem estado "saindo": a idempotência do backend cobre o duplo toque (Q12).

## Validação

- Backend (integração): entrar, guardar o cookie, `POST /auth/logout`, repetir `/auth/me` com o cookie guardado e esperar 401; segunda sessão da mesma pessoa continua 200; logout repetido, sem cookie e com token inválido ou expirado dá 204; token fabricado sem `jti` é recusado; duas instâncias simuladas (dois contextos sobre o mesmo banco) recusam o mesmo token; falha de gravação dá 500 e mantém a sessão; limpeza apaga só linhas expiradas; login Google e local geram token com `jti`.
- Backend (unidade): URL de `start` contém `prompt=select_account`; `parseToken` rejeita sem `jti`.
- Ajustar helpers de teste que fabricam tokens para usar `generateToken`, e o `SecurityConfig` e testes que citam `/auth/expire-cookie`.
- Playwright (mocks de rede; o backend real é coberto pelos testes de integração acima): sair volta ao login; entrar com outra pessoa mostra só os dados dela, sem família, membros nem e-mail anteriores no DOM e sem campos de edição abertos; erro do logout mantém a pessoa dentro com a mensagem.
