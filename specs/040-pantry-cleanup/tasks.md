# Tasks: Pantry Cleanup

**Input**: Documentos em `specs/040-pantry-cleanup/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md)

**Organization**: Tarefas por user story. Regras, contrato e decisões ficam na Spec e no Solutions; as tarefas só os referenciam.

**Bloqueio**: as tasks são feitas na `feat/040-pantry-cleanup`, criada a partir da `spec/040-pantry-cleanup` sem esperar merge, com PR único de docs e código (modo autônomo, `docs/workflow.md`). Um commit por task citando o ID.

## Phase 1: User Stories 2 e 3 - Regra de visibilidade (Priority: P1)

**Independent Test**: conforme as US2 e US3 da [Spec](spec.md).

- [x] T001 [US2] [US3] **Regra e dados**: migration V9 (tabela `pantry_removal` e `purchase.created_at`), `removedAt` e `purchasedAt` no `Row` (despensa e sugestões), `hidden` no estimador e nos grupos, aplicada à despensa, às sugestões (027) e às receitas (033) ([Solutions, Visibilidade](solutions.md#visibilidade-q2-q3-q6)). Testes: `PantryEstimatorTest` e integração com última compra hoje e futura, compra registrada depois da remoção e cupom antigo registrado depois; `created_at` preenchido na criação e intacto na edição da compra; consulta SQL constante.

## Phase 2: User Story 1 - Remover e desfazer (Priority: P1)

- [x] T002 [US1] **Rotas**: `PUT` e `DELETE` da remoção e 404 do ajuste em produto escondido ([Solutions, Contrato de API](solutions.md#contrato-de-api)). Testes de integração: 204, idempotência, 400, 404, 403 e catálogo e compras intactos.
- [x] T003 [US1] **Tela**: serviço, menu "More" com "Remove" e aviso com "Undo" ([Solutions, Frontend](solutions.md#frontend)).
- [x] T004 [US1] **Testes da tela** em `frontend/tests/pantry-cleanup.spec.ts` (360 px, mocks) e `pantry-cleanup-integration.spec.ts`: casos da [Solutions, Validação](solutions.md#validação). Ajustar testes da 026 e 027 afetados, sem mudar o que verificam.

## Phase 3: Fechamento

- [ ] T005 **Celular e entrega**: sem rolagem horizontal a 360 px, alvos de 44 px, screenshots no PR, gates verdes.

## Dependências

T001 antes de T002. T003 depois de T002. T004 depois de T003. T005 por último.
