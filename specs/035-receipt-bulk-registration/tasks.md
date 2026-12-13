# Tasks: Receipt Bulk Registration

**Input**: Documentos em `specs/035-receipt-bulk-registration/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md)

**Organization**: Tarefas por user story. Regras e decisões ficam na Spec e no Solutions; as tarefas só os referenciam.

**Bloqueio**: liberadas depois do merge da spec na `develop`. A implementação acontece em `feat/035-receipt-bulk-registration`, com um commit por task citando o ID.

## Phase 1: User Story 1 - Confirmar sem preencher item a item (Priority: P1)

**Independent Test**: conforme a US1 da [Spec](spec.md).

- [x] T001 [US1] **Unidade total** (Plan, etapa 1): `equivalentUnit` em `frontend/src/services/receipt.ts` com a tabela e o fallback "unidade" ([Solutions, Unidade](solutions.md#unidade-q1-q2)). Unitários em `frontend/tests/receipt-units.spec.ts`.
- [ ] T002 [US1] **Categoria "Other" e selo** no `ReceiptImport` ([Solutions, Categoria](solutions.md#categoria-q3)). Ajustar os testes da 017 e da 034 que esperam unidade ou categoria vazia, sem mudar o que verificam; suíte Playwright completa verde.
- [ ] T003 [US1] **Teste da US1** em `frontend/tests/receipt-bulk-registration.spec.ts` (360 px, mocks): códigos PCT, CX, LT e desconhecido, "Other" com selo, sugestão da 034 mantida, cupom de 200 itens confirmado sem ação por item.

## Phase 2: User Story 2 - Corrigir em lote (Priority: P1)

- [ ] T004 [US2] **Seleção e barra de lote** (Plan, etapa 2) em `ReceiptImport.tsx` e `App.css`: `selected`, "Select item N", "Select all shown", "Clear selection", "Bulk category", "Bulk unit", "Apply to N selected items", contagem de linhas sem quantidade ([Solutions, Estado de lote e filtro](solutions.md#estado-de-lote-e-filtro-q4-a-q7)).
- [ ] T005 [US2] **Teste da US2** no mesmo arquivo: lote de categoria e de unidade, grupo único, "Apply" desabilitado, seleção total e limpa, destaque dos campos vazios ao confirmar depois do lote de unidade (validação da 017) e fluxo manual com código desconhecido sem aviso.

## Phase 3: User Story 3 - Filtrar "Other" (Priority: P2)

- [ ] T006 [US3] **Filtro "Show only items in Other"** com "Showing M of N items", "No items in Other." e limpeza da seleção ([Solutions](solutions.md#estado-de-lote-e-filtro-q4-a-q7)).
- [ ] T007 [US3] **Teste da US3**: filtro, itens corrigidos saindo da vista, escondidos mantidos na compra enviada.

## Phase 4: Fechamento

- [ ] T008 **Celular e backend real**: sem rolagem horizontal e alvos de 44 px a 360 px; teste em `receipt-import-integration.spec.ts` ([Solutions, Validação](solutions.md#validação)); screenshots no PR.
- [ ] T009 **Status**: marcar a 035 como concluída em `docs/product-vision.md` (tabela de status) ao final do PR de implementação.

## Dependências

T001 e T002 antes de T004. Cada teste logo após a sua implementação. T008 por último.
