# Tasks: Market History

**Input**: Design documents from `specs/016-market-history/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [solutions.md](solutions.md)

**Organization**: Tasks are grouped by user story. This feature reuses the existing application setup and family-scoped read APIs; no setup, backend, schema, or API tasks are needed.

## Phase 1: Setup

No setup task is required; the frontend, authentication, and existing store and purchase queries are already available.

## Phase 2: Foundational

No new foundational task is required. The implementation must continue using the existing family-scoped queries.

## Phase 3: User Story 1 - Consultar histórico por estabelecimento (Priority: P1)

**Goal**: Consultar compras agrupadas por estabelecimento, preservando identidades, registros repetidos, ordenação e estados vazios ou indisponíveis.

**Independent Test**: Com estabelecimentos e compras de uma família disponíveis, verificar na área Markets o agrupamento por ID, detalhes, IDs de compras e produtos, multiplicidade de itens repetidos, ordenação por data, estabelecimento sem compras, distinção entre lista vazia e falha de consulta e estados de sessão expirada ou família ausente sem divulgação de dados.

### Tests

- [X] T001 [P] [US1] Criar testes Playwright para agrupamento por `store.id`, estabelecimentos homônimos, compras e itens repetidos, compras na mesma data, ordenação por data, estabelecimento sem compras, falha de consulta, sessão expirada, família ausente e ausência de requisições de escrita em `frontend/tests/market-history.spec.ts`.

### Implementation

- [X] T002 [US1] Integrar `listStores` e `listPurchases` à página Markets; agrupar por ID do estabelecimento, preservar registros e IDs, ordenar por data decrescente e distinguir histórico vazio de falha em `frontend/src/pages/StorePage.tsx`.

## Phase 4: User Story 2 - Identificar o estabelecimento mais recentemente utilizado (Priority: P1)

**Goal**: Identificar todos os estabelecimentos associados à maior data de compra registrada, sem desempate arbitrário.

**Independent Test**: Consultar compras em diferentes estabelecimentos e datas; verificar o resultado para maior data, empate entre estabelecimentos, data futura e família sem compras.

### Tests

- [X] T003 [P] [US2] Criar testes Playwright para maior data, empate entre estabelecimentos, datas futuras e ausência de compras em `frontend/tests/market-history-recent.spec.ts`.

### Implementation

- [X] T004 [US2] Apresentar na página Markets o resumo dos estabelecimentos associados à maior data de compra, mantendo todos os empatados e distinguindo família sem compras em `frontend/src/pages/StorePage.tsx`.

## Phase 5: Polish & Cross-Cutting Validation

- [X] T005 Executar e registrar Frontend Build, Backend Build, Unit Tests, Integration Tests, Playwright, ESLint, Checkstyle e Spotless nos projetos `frontend/` e `backend/`; confirmar nas configurações do repositório que Dependabot permanece habilitado.

**Validation note**: Os alertas de vulnerabilidade do Dependabot estão habilitados; automated security fixes estão desabilitados nas configurações do repositório. Nenhuma configuração global foi alterada por esta feature.

## Dependencies & Execution Order

### Phase Dependencies

- **Setup e Foundational**: não possuem tarefas; a infraestrutura e as consultas necessárias já existem.
- **US1**: T001 deve falhar antes da implementação T002.
- **US2**: T003 deve falhar antes da implementação T004; T004 depende também de T002, pois complementa os dados carregados e a página alterada por US1.
- **Validation**: T005 depende de T002 e T004.

### Parallel Opportunities

- T001 e T003 podem ser preparados em paralelo, pois alteram arquivos de teste distintos.
- T002 e T004 não devem ser executados em paralelo porque alteram `frontend/src/pages/StorePage.tsx` e T004 depende da consulta implementada em T002.

## Implementation Strategy

1. Implementar e validar US1 como MVP, seguindo Red → Green → Refactor.
2. Adicionar US2 sobre os dados já carregados por US1, também seguindo Red → Green → Refactor.
3. Executar T005 após ambas as histórias e registrar os resultados reais dos gates.
