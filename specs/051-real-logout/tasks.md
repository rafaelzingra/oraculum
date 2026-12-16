# Tasks: Real Logout

**Input**: Documentos em `specs/051-real-logout/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md)

**Organization**: Tarefas por user story. Regras e contrato ficam na Spec e no Solutions; as tarefas só os referenciam.

**Bloqueio**: as tasks são feitas na `feat/051-real-logout`, criada a partir da `spec/051-real-logout` sem esperar merge, com PR único de docs e código (modo autônomo, `docs/workflow.md`), um commit por task citando o ID. Sem BLOQUEIO: não há insumo externo.

## Phase 1: Backend (US1)

- [x] T001 [US1] **Migration, `jti` e filtro**: V18 `revoked_session`, `RevokedSessionRepository`, `jti` em `generateToken` e exigido em `parseToken`, filtro recusando token sem `jti`, encerrado ou com falha de consulta ([Solutions, Banco, Token e Validação de sessão](solutions.md#contrato-de-api)).
- [ ] T002 [US1] **`POST /auth/logout`**: nova rota pública e idempotente que grava o `jti` e apaga o cookie, 500 sem apagar em falha, limpeza de expiradas na mesma transação; remover `/auth/expire-cookie` do controller e do `SecurityConfig`.
- [ ] T003 [US1] **Testes de backend**: cenários do Solutions (Validação), incluindo token anterior recusado, outra sessão preservada, duas instâncias sobre o mesmo banco, sem `jti` recusado e ajuste dos helpers de teste que fabricam tokens.

## Phase 2: Google e frontend (US2, US3)

- [ ] T004 [US2] **Escolha de conta**: `prompt=select_account` na URL de `start` e teste de unidade.
- [ ] T005 [US3] **Frontend**: `signOut` para `POST /auth/logout`, `handleExpire` zerando todo o estado em memória listado ([Solutions, Frontend](solutions.md#frontend)).

## Phase 3: Fechamento

- [ ] T006 **Testes Playwright**: cenários do Solutions (Validação), incluindo a checagem de que família e e-mail anteriores não aparecem no DOM, e ajuste de mocks que citam `/auth/expire-cookie`.
- [ ] T007 **Gates**: suíte do backend, `tsc`, lint e Playwright verdes; conferir que nenhuma referência a `/auth/expire-cookie` sobrou.

## Dependências

T001 antes de T002; T002 antes de T003 e T005; T004 independente; T006 depois de T005; T007 por último.
