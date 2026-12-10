# Tasks: Pantry Foundation

**Input**: [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md) e [plan.md](plan.md).

**Prerequisites**: Aprovação e merge dos documentos; criação de `feat/015-pantry-foundation` a partir de `develop` atualizado.

**Organization**: Tasks agrupadas por capacidade e User Story. Testes automatizados são necessários conforme o Handbook; não há requisito geral de TDD.

**Path conventions**: Caminhos relativos à raiz do repositório.

## Phase 1: Setup

Nenhuma nova dependência ou infraestrutura é necessária. Usar PostgreSQL e serviços de teste isolados conforme [plan.md](plan.md).

## Phase 2: Foundational — Persistência e API

**Purpose**: Disponibilizar persistência e contratos familiares usados pelas três histórias.

- [x] T001 [P] Criar teste de integração de esquema em `backend/src/test/java/com/oraculum/backend/pantry/PantrySchemaIntegrationTest.java` para banco novo e existente, inicialização idempotente, preservação de dados, vínculo familiar do produto e limites decimais.
- [x] T002 Evoluir `backend/src/main/resources/schema.sql` para armazenar entradas individuais da despensa, chaves por família e produto, quantidade e instante de registro, conforme [solutions.md](solutions.md).
- [x] T003 [P] Criar testes unitários em `backend/src/test/java/com/oraculum/backend/pantry/PantryServiceTest.java` para limites e precisão de quantidade, resolução da família, referências de produto e agregação exata de entradas repetidas.
- [x] T004 Criar testes de integração em `backend/src/test/java/com/oraculum/backend/pantry/PantryIntegrationTest.java` para POST e GET, autenticação, ausência de família, produto inexistente ou alheio com rejeições indistinguíveis, campos extras, entradas repetidas, agregação e isolamento. Executá-los antes da implementação da API.
- [x] T005 Implementar `PantryDtos.java`, `PantryRepository.java`, `PantryService.java` e `PantryController.java` em `backend/src/main/java/com/oraculum/backend/pantry/` para os contratos POST/GET; proteger as rotas necessárias em `backend/src/main/java/com/oraculum/backend/auth/SecurityConfig.java` e fazer T003-T004 passar.

## Phase 3: User Story 1 — Registrar entrada na despensa (P1, MVP)

**Goal**: Registrar uma entrada manual válida para produto do catálogo familiar e refletir a confirmação e o total registrado.

**Independent Test**: Selecionar produto familiar, registrar uma quantidade válida e confirmar que a entrada foi preservada e incluída exatamente uma vez no total recebido registrado.

### Tests

- [x] T006 [P] [US1] Criar testes Playwright em `frontend/tests/pantry-create.spec.ts` para registrar e cancelar uma entrada, validar quantidade, distinguir produtos homônimos, tratar catálogo vazio ou indisponível e impedir reenvio automático após resposta desconhecida.

### Implementation

- [x] T007 [US1] Implementar tipos, chamadas de entrada e carregamento de produtos em `frontend/src/types/pantry.ts` e `frontend/src/services/pantry.ts`; criar o formulário e sua confirmação em `frontend/src/pages/PantryPage.tsx` e integrar a página autenticada em `frontend/src/App.tsx`. Fazer T006 passar e atualizar os dados após confirmação sem repetir automaticamente o POST.

## Phase 4: User Story 2 — Consultar totais recebidos registrados (P1)

**Goal**: Mostrar cada produto da despensa uma vez, com a soma exata das entradas, identificada como total registrado e não como estoque físico atual.

**Independent Test**: Registrar entradas para um ou mais produtos e verificar os totais por identidade e unidade, incluindo lista vazia e falha de consulta.

### Tests

- [x] T008 [P] [US2] Criar cenários Playwright em `frontend/tests/pantry-summary.spec.ts` para soma exata de entradas repetidas, produtos distintos e homônimos, unidade, estado vazio versus falha e rótulo explícito do total registrado.

### Implementation

- [x] T009 [US2] Implementar a apresentação agrupada por produto e seus estados de carregamento, vazio e erro em `frontend/src/pages/PantryPage.tsx`, reutilizando `frontend/src/services/pantry.ts` e fazendo T008 passar.

## Phase 5: User Story 3 — Consultar histórico de entradas (P2)

**Goal**: Apresentar cada entrada sem deduplicação, incluindo identidade do produto, quantidade, unidade e data de registro.

**Independent Test**: Registrar várias entradas do mesmo produto, consultar o histórico e verificar que cada uma permanece separada e corresponde ao total exibido.

### Tests

- [x] T010 [P] [US3] Criar cenários Playwright em `frontend/tests/pantry-history.spec.ts` para entradas repetidas, identidades de produtos homônimos, quantidade, unidade e data do registro.

### Implementation

- [x] T011 [US3] Implementar a apresentação do histórico individual e sua ordenação estável em `frontend/src/pages/PantryPage.tsx`, sem oferecer edição, exclusão, saídas ou ajustes, e fazer T010 passar.

## Phase 6: Polish e Validação

- [x] T012 Executar testes unitários e de integração, suíte Playwright e quality gates definidos em `specs/015-pantry-foundation/plan.md`; confirmar que compras e lista de compras permanecem inalteradas e registrar os resultados desta validação abaixo.

### Resultados da validação

- Backend: 27 testes unitários e 53 testes de integração aprovados; integração executada em PostgreSQL isolado.
- Backend build, Checkstyle e Spotless aprovados.
- Frontend build, ESLint e Oxlint aprovados.
- Playwright: 84 testes aprovados.
- Revisão do diff: nenhuma implementação de compras ou lista de compras foi alterada.

## Dependencies & Execution Order

- T001 e T003 podem ser executados em paralelo por atuarem em arquivos de teste diferentes; T002 depende de T001.
- T004 depende do esquema T002 e precede a implementação T005; T005 também depende de T003.
- T006 precede T007; T007 depende da API implementada em T005.
- T008 precede T009; T009 depende de T007.
- T010 precede T011; T011 depende de T009.
- T012 depende da conclusão de T005, T007, T009 e T011.

## Parallel Examples

```text
T001 PantrySchemaIntegrationTest.java
T003 PantryServiceTest.java
```

```text
T006 pantry-create.spec.ts
T008 pantry-summary.spec.ts
T010 pantry-history.spec.ts
```

Os cenários de interface podem ser escritos em paralelo em arquivos separados; suas implementações devem seguir as dependências indicadas, pois compartilham `PantryPage.tsx`.

## Implementation Strategy

**MVP**: Concluir a fundação e a User Story 1, habilitando registro manual de entrada e confirmação do total recebido registrado.

**Entrega incremental**: Adicionar a consulta agrupada da User Story 2 e, em seguida, a apresentação individual do histórico da User Story 3. Executar os gates aplicáveis antes do PR.
