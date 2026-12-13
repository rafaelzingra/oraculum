# Tasks: Spending Insights

**Input**: Documentos em `specs/032-spending-insights/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md)

**Organization**: Tarefas por user story. Regras e decisões ficam na Spec e no Solutions; as tarefas só os referenciam.

**Bloqueio**: as tasks são feitas na `feat/032-spending-insights`, criada a partir da `spec/032-spending-insights` sem esperar merge, com PR único de docs e código (modo autônomo, `docs/workflow.md`), um commit por task citando o ID.

## Phase 1: User Story 1 - Gasto do mês e comparação (Priority: P1)

**Independent Test**: conforme a US1 da [Spec](spec.md).

- [x] T001 [US1] **Resumo do mês** em `frontend/src/services/insights.ts`: dinheiro em centavos, total, variação, cartões ([Solutions, Agregação](solutions.md#agregação-frontendsrcservicesinsightsts-funções-puras)). Unitários primeiro em `frontend/tests/insights.spec.ts`.
- [x] T002 [US1] **Tela e navegação**: `InsightsPage.tsx`, item "Insights" em `Layouts.tsx`, view em `App.tsx`, seletor de mês, estados e estilos ([Solutions, Interface](solutions.md#interface-frontendsrcpagesinsightspagetsx-estilos-em-appcss)). Teste Playwright com mocks em `frontend/tests/spending-insights.spec.ts`.

## Phase 2: User Story 2 - Categoria e mercado (Priority: P1)

- [x] T003 [US2] **Agrupamentos** no `insights.ts` (categoria, mercado por `store.id`, percentuais) e listas com barras na tela. Testes unitários e Playwright.

## Phase 3: User Story 3 - Tendência e acima do histórico (Priority: P2)

- [ ] T004 [US3] **Tendência de preço e acima do histórico** no `insights.ts` (regras do Grill Q5 e Q6) e listas na tela. Testes unitários e Playwright.

## Phase 4: Fechamento

- [ ] T005 **Celular e backend real**: sem rolagem horizontal e alvos de 44 px a 360 px; `spending-insights-integration.spec.ts`; ausência de escrita; screenshots no PR.
- [ ] T006 **Status**: acrescentar a 032 como concluída na tabela de status de `docs/product-vision.md` ao final do PR.

## Dependências

T001 antes de T002; T003 e T004 depois de T002. T005 por último.
