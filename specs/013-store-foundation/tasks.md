# Tasks: Store Foundation

**Input**: [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md) e [plan.md](plan.md).

**Prerequisites**: Aprovação e merge dos documentos da feature; criação de `feat/013-store-foundation` a partir de `develop` atualizado.

**Organization**: Tarefas agrupadas por User Story. Testes automatizados são obrigatórios; sua ordem de criação não é requisito.

**Path conventions**: Caminhos relativos à raiz. Testes Java usam as tags e perfis Maven existentes.

## Phase 1: Setup

Nenhuma nova dependência é necessária. Usar ambiente e PostgreSQL UTF-8 de teste isolados conforme [plan.md](plan.md).

## Phase 2: Foundational — Persistência e Segurança

**Purpose**: Disponibilizar o modelo e a proteção compartilhados pelas histórias.

- [X] T001 Criar tabela idempotente de estabelecimentos com identidade própria, vínculo familiar, nome e restrições conforme [solutions.md](solutions.md) em `backend/src/main/resources/schema.sql`.
- [X] T002 [P] Criar o modelo de estabelecimento em `backend/src/main/java/com/oraculum/backend/store/Store.java` e proteger a rota exata em `backend/src/main/java/com/oraculum/backend/auth/SecurityConfig.java`.
- [X] T003 Criar testes de integração de banco novo e existente, UTF-8, reinicialização idempotente, preservação de dados e restrições em `backend/src/test/java/com/oraculum/backend/store/StoreSchemaIntegrationTest.java`.

## Phase 3: User Story 1 — Cadastrar estabelecimentos (P1, MVP)

**Goal**: Cadastrar estabelecimento e consultar a confirmação na família autenticada.

**Independent Test**: Cadastrar nome válido, consultar novamente e verificar cancelamento, validação, isolamento e resultado desconhecido.

- [X] T004 [US1] Implementar inserção e consulta por família em `backend/src/main/java/com/oraculum/backend/store/StoreRepository.java` e cadastro transacional com validação Unicode e resolução da família em `backend/src/main/java/com/oraculum/backend/store/StoreService.java`.
- [X] T005 [US1] Implementar POST e consulta mínima GET com contratos estritos, autenticação e erros reconhecíveis em `backend/src/main/java/com/oraculum/backend/store/StoreController.java` e `backend/src/main/java/com/oraculum/backend/store/StoreDtos.java`.
- [X] T006 [US1] Implementar tipo, chamadas de cadastro e consulta e tratamento de confirmação e recuperação em `frontend/src/types/store.ts` e `frontend/src/services/store.ts`, reutilizando `frontend/src/services/mutation.ts`.
- [X] T007 [US1] Implementar página de cadastro e consulta mínima com cancelamento, validação, aviso de reenvio, identificação estável e proteção contra sobreposição e respostas tardias em `frontend/src/pages/StorePage.tsx`; integrar navegação Markets e retorno ao topo em `frontend/src/App.tsx` e `frontend/src/layout/Layouts.tsx`.
- [X] T008 [P] [US1] Criar testes unitários de limites Unicode, espaços externos, preservação do nome e associação familiar em `backend/src/test/java/com/oraculum/backend/store/StoreServiceTest.java`.
- [X] T009 [P] [US1] Criar testes de integração de cadastro, autenticação, ausência de família, rejeição de família informada, nomes repetidos, persistência e falha sem registro parcial em `backend/src/test/java/com/oraculum/backend/store/StoreIntegrationTest.java`.
- [X] T010 [P] [US1] Criar cenários Playwright em `frontend/tests/store-create.spec.ts` para cadastro, cancelamento, sucesso confirmado com registro apresentado, rejeição confirmada distinta de resultado desconhecido, reconsulta sem repetir cadastro, falha de reconsulta mantendo resultado desconhecido, expiração de sessão, aviso de reenvio e respostas tardias.
- [X] T011 [P] [US1] Criar teste unitário da validação de nome do frontend em `frontend/tests/store-validation.spec.ts`, usando o runner Playwright existente e casos equivalentes aos de `backend/src/test/java/com/oraculum/backend/store/StoreServiceTest.java`, incluindo limites, espaços Unicode enumerados em [solutions.md](solutions.md) e caracteres suplementares.

## Phase 4: User Story 2 — Consultar estabelecimentos (P1)

**Goal**: Apresentar os registros da família, identificando homônimos e distinguindo vazio de falha.

**Independent Test**: Consultar registros de duas famílias, nomes iguais, cadastro vazio e falha de consulta sem divulgar dados externos.

- [X] T012 [US2] Completar os estados de carregamento, vazio, indisponibilidade, ausência de família e autenticação expirada na consulta em `frontend/src/pages/StorePage.tsx` e `frontend/src/services/store.ts`.
- [X] T013 [US2] Criar testes de integração de GET, isolamento entre famílias, parâmetros não previstos, autenticação, ausência de família e identidades distintas em `backend/src/test/java/com/oraculum/backend/store/StoreIntegrationTest.java`.
- [X] T014 [P] [US2] Criar cenários Playwright de consulta, identificações estáveis, vazio versus falha e navegação entre páginas em desktop e mobile, incluindo o topo de Markets, em `frontend/tests/store-list.spec.ts`.

## Phase 5: Polish e Validação

- [X] T015 Executar os gates e cenários integrados definidos em `specs/013-store-foundation/plan.md` com serviços e banco isolados; registrar os resultados em `specs/013-store-foundation/tasks.md`.

**Resultados**: Build frontend e backend, testes unitários e de integração Maven, 60 testes Playwright, Oxlint, ESLint e Checkstyle aprovados. Spotless aprovado em cópia temporária com finais de linha LF canônicos; a cópia Windows com CRLF falha nessa verificação em Linux. Dependabot habilitado, sem alertas abertos na consulta realizada. PostgreSQL e backend de validação foram isolados.

## Dependencies & Execution Order

- T001 e T002 podem ocorrer em paralelo; T003 depende de T001.
- US1 depende da fundação. T004 precede T005; T006 depende de T005; T007 depende de T006. T008-T011 podem ocorrer em paralelo em arquivos distintos depois que suas dependências de implementação estiverem disponíveis.
- US2 reutiliza a consulta mínima da US1. T012 depende de T006-T007; T013 depende de T005 e T009, pois compartilha o arquivo de integração; T014 depende de T012 e pode ocorrer em paralelo com T013.
- T015 depende da conclusão das duas histórias. Alterações em `StorePage.tsx` e `store.ts` devem ser coordenadas entre histórias.

## Parallel Examples

```text
T008 StoreServiceTest.java
T009 StoreIntegrationTest.java
T010 store-create.spec.ts
T011 store-validation.spec.ts
```

```text
T013 StoreIntegrationTest.java
T014 store-list.spec.ts
```

## Implementation Strategy

**MVP**: Concluir fundação e US1, incluindo consulta mínima e testes de cadastro. Validar o fluxo independentemente.

**Entrega incremental**: Completar US2 com estados de consulta e isolamento; executar regressão, validação integrada e gates antes do PR de implementação.
