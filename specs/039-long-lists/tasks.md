# Tasks: Long Lists

**Input**: Documentos em `specs/039-long-lists/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md)

**Organization**: Tarefas por user story. Regras e decisões ficam na Spec e no Solutions; as tarefas só os referenciam.

**Bloqueio**: as tasks são feitas na `feat/039-long-lists`, criada a partir da `spec/039-long-lists` sem esperar merge, com PR único de docs e código (modo autônomo, `docs/workflow.md`). Um commit por task citando o ID.

## Phase 1: Base (Priority: P1)

- [x] T001 [US2] **Helpers e controle**: `pagination.ts` (`PAGE_SIZE`, `usePagination`, `matchesQuery`), `Pagination`, `PagedList` e CSS da barra de páginas, 360 px ([Solutions, Paginação e Busca](solutions.md#paginação-q1-q2-q4-q6-q12)). `clampPage` e `slicePage` como funções puras, testadas no Playwright sem `page` (não há vitest/RTL); hook e componente ficam para o Playwright com mocks ([Solutions, Validação](solutions.md#validação)).
- [x] T002 [US5] **Rótulos**: `labels.ts` (`productLabel`, `purchaseLabel`, `disambiguate`) com testes Playwright sem `page` para as funções puras ([Solutions, Sem ID na tela](solutions.md#sem-id-na-tela-q10-q11-k3)).

## Phase 2: User Story 1 - Cupom grande (Priority: P1)

- [x] T003 [US1] **Revisão paginada**: páginas, busca "Search receipt items", filtro "Other" combinado, "Select all matching" e lote global ([Solutions, Revisão do cupom](solutions.md#revisão-do-cupom-q7-q8-k2)).
- [x] T004 [US1] **Confirmação**: item inválido em outra página leva à página dele e foca o campo; valor preservado ao trocar de página. Erro de produto novo leva à página da primeira linha do grupo. Cobertura via Playwright com mocks (cupom de 200 itens), não teste de componente.

## Phase 3: User Story 2 e 3 - Demais listas (Priority: P1)

- [x] T005 [US2] **Catálogo e despensa**: paginação e buscas "Search products" e "Search pantry", combinadas com o filtro de status e ajuste da página após exclusão.
- [x] T006 [US3] **Compras, mercados e outras**: `PurchaseList` (compras e itens), `StorePage` (mercados e compras por mercado), `FamilyPage` (membros), `RecipesPage` e `BillReminderList`.

## Phase 4: User Story 4 - Lista de compras (Priority: P1)

- [x] T007 [US4] **Comprados recolhidos**: grupo "Completed (N)" com `aria-expanded` ([Solutions, Lista de compras](solutions.md#lista-de-compras-q9)).

## Phase 5: User Story 5 - Sem ID (Priority: P1)

- [x] T008 [US5] **Remover IDs**: texto visível, seletores, títulos e `aria-label` em compras, mercados, catálogo, Família, `PurchaseFormFields`, `ReceiptImport` e no rótulo do responsável principal (`App.tsx`). Inclui os rótulos de `FamilyPage.tsx` (`Edit member name`, `Save member`, `Cancel edit`, `{member.id}`) e de `StorePage.tsx` (`Edit`, `Delete`, `Confirm delete`, `Keep`) listados no Solutions.

## Phase 6: Fechamento

- [ ] T009 **Testes**: `frontend/tests/long-lists.spec.ts` (inclui a varredura sem ID em Família, Mercados e Compras com dados duplicados; troca de família/seção reiniciando busca e página; erro de carga sem lista vazia nem "Page 0 of 0"; grupo de produto novo em páginas diferentes; lista curta sem total e sem botões, e com total só com busca ou filtro ativo) e ajuste dos testes existentes (navegação até a página e rótulos sem ID), sem mudar o que verificam ([Solutions, Validação](solutions.md#validação)).
- [ ] T010 **Guia de interface**: regras de listas longas e de não mostrar IDs em `docs/ui-guidelines.md`, e a linha do item marcado passa a citar o grupo "Completed (N)" ([Solutions, Guia de interface](solutions.md#guia-de-interface-q13)).
- [ ] T011 **Entrega**: fluxos de cupom, catálogo, compras e despensa com backend real verdes; sem rolagem horizontal a 360 px; screenshots no PR; gates verdes.

## Dependências

T001 e T002 antes de todas. T003 antes de T004. T005, T006, T007 e T008 depois de T001 e T002. T009 depois de T008. T010 e T011 por último.
