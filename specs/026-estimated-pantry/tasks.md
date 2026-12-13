# Tasks: Estimated Pantry

**Input**: Documentos em `specs/026-estimated-pantry/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md)

**Organization**: Tarefas por user story. Regras, contrato e decisões ficam na Spec e no Solutions; as tarefas só os referenciam.

**Bloqueio**: as tasks são feitas na `feat/026-estimated-pantry`, criada a partir da `spec/026-estimated-pantry` sem esperar merge, com PR único de docs e código (modo autônomo, `docs/workflow.md`). Um commit por task citando o ID. A suíte do backend fica verde a cada task.

## Phase 1: User Story 1 - Ver o que provavelmente tenho (Priority: P1)

**Independent Test**: conforme a US1 da [Spec](spec.md).

- [x] T001 [US1] **Estimador** `PantryEstimator` puro e `PantryEstimatorTest` ([Solutions, Estimativa](solutions.md#estimativa)).
- [x] T002 [US1] **Desacoplar o catálogo da 015**: remover `hasPantryEntries`, o uso `pantry` em `usage` (`ProductRepository`) e o bloqueio de troca de unidade (`ProductService`), e ajustar os testes do catálogo que citavam a despensa ([Solutions, Remoções](solutions.md#remoções-grill-q5-fr-007), parte do catálogo). A tabela `pantry_entry` e a API antiga ainda existem; suíte do backend verde.
- [x] T003 [US1] **Leitura**: `pantry_adjustment` e `DROP TABLE pantry_entry` (hoje na migration `V3__estimated_pantry.sql`, após a Feature 022); remover `PantryController`/`PantryDtos`/`PantryRepository`/`PantryService` da 015 e seus testes; consulta agregada, novo `PantryService` e `GET /families/me/pantry` ([Solutions, Contrato](solutions.md#contrato-de-api)); testes de integração de status, isolamento e consulta agregada com 500 produtos (SC-003, [Solutions, Validação](solutions.md#validação)); suíte do backend verde.
- [x] T004 [US1] **Tela**: nova `PantryPage`, `services/pantry.ts` e `types/pantry.ts`, com aviso, cartões e estados; remover as specs da 015 e a mensagem de unidade em `services/catalog.ts`, e ajustar as que citavam a despensa; teste Playwright com mocks.

## Phase 2: User Story 2 - Corrigir a estimativa (Priority: P1)

- [x] T005 [US2] **Ajuste no backend**: `PUT .../adjustment` com vigência e substituição; testes unitários e de integração.
- [x] T006 [US2] **Ajuste na tela**: "Ran out" e "Still have", selo "Adjusted manually" e falha sem mudar o estado; testes com mocks.

## Phase 3: User Story 3 - Filtrar e resumir (Priority: P2)

- [x] T007 [US3] **Contadores e filtros** com "Showing M of N products" e "No products in this status."; testes com mocks.

## Phase 4: Fechamento

- [x] T008 **Celular e backend real**: sem rolagem horizontal e alvos de 44 px a 360 px; `pantry-estimated-integration.spec.ts` ([Solutions, Validação](solutions.md#validação)); screenshots no PR.
- [x] T009 **Status**: marcar a 026 como concluída em `docs/product-vision.md` (tabela de status) ao final do PR.

## Dependências

T001 antes de T003. T002 antes de T003 (o catálogo deixa de consultar a despensa antes de a tabela ser removida). T003 antes de T004. T005 antes de T006. T008 por último.
