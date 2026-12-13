# Tasks: Shopping List Cycle

**Input**: Documentos em `specs/025-shopping-list-cycle/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md)

**Organization**: Tarefas por user story. Regras e contrato ficam na Spec e no Solutions; as tarefas só os referenciam.

**Bloqueio**: as tasks são feitas na `feat/025-shopping-list-cycle`, criada a partir da `spec/*` sem esperar merge, com PR único de docs e código (modo autônomo, `docs/workflow.md`). Um commit por task citando o ID.

## Phase 1: User Story 1 - Marcar itens como fixos (Priority: P1)

**Independent Test**: conforme a US1 da [Spec](spec.md).

- [x] T001 [US1] **Backend do fixo**: coluna `fixed` (hoje na migration `V2__shopping_list_item_fixed.sql`, após a Feature 022), `ShoppingListItem`/`ItemResponse`/repositório/serviço e `PATCH /items/{id}/fixed` ([Solutions, Contrato e Dados](solutions.md#contrato-de-api)). Testes de integração (padrão, idempotência, 400, 401, 409, isolamento) e ajuste dos testes existentes da lista.
- [x] T002 [US1] **Frontend do fixo**: `types/shoppingList.ts`, `services/shoppingList.ts` e `ShoppingList.tsx` com selo e ação ([Solutions, Frontend](solutions.md#frontend)); mocks de lista com `fixed`. Teste Playwright em `frontend/tests/shopping-list-cycle.spec.ts` (alternância, desconhecido, rejeição, 360 px).

## Phase 2: User Story 2 - Zerar a lista ao registrar a compra (Priority: P1)

- [x] T003 [US2] **Ciclo**: `finishCycle` no repositório e chamada em `PurchaseService.create` ([Solutions, Ciclo](solutions.md#ciclo-q1-q2)). Testes `ShoppingListCycleIntegrationTest` (compra manual e por cupom, reversão em compra rejeitada, lista vazia, PUT/DELETE sem efeito, isolamento).

## Phase 2b: User Story 4 - Finalizar sem registrar compra (Priority: P1)

- [x] T007 [US4] **Finish shopping** (Grill Q1 revisto pelo Rafael): `POST /families/me/shopping-list/finish` e `ShoppingListService.finish`; botão com confirmação em `ShoppingList.tsx` e `finishShopping` no serviço ([Solutions](solutions.md#contrato-de-api)). Testes: `ShoppingListCycleIntegrationTest` (ciclo sem compra, lista vazia, 400, 403, 409, isolamento), Playwright com mocks e com backend real.

## Phase 3: User Story 3 - Adicionar à mão (Priority: P2)

- [x] T004 [US3] **Adição após o ciclo**: teste de que o item adicionado nasce necessário e não fixo, e de que readicionar um fixo não duplica nem desfaz a marca (backend e Playwright).

## Phase 4: Fechamento

- [x] T005 **Backend real e celular**: teste de integração em Playwright (fixar, registrar compra, ver só o fixo) e conferência a 360 px; screenshots no PR ([Solutions, Validação](solutions.md#validação)).
- [x] T006 **Status**: marcar a 025 como concluída na tabela de status de `docs/product-vision.md` ao final do PR.

## Dependências

T001 antes de T002 e T003. T004 depois de T003. T007 depois de T003. T005 e T006 por último.
