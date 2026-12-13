# Tasks: Purchase Management

**Input**: Documentos em `specs/020-purchase-management/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md)

**Organization**: Tarefas por etapa do plano. Contratos, regras e decisões técnicas ficam na Spec e no Solutions; as tarefas só os referenciam.

**Bloqueio**: liberadas depois do merge da spec na `develop`. A implementação acontece em `feat/020-purchase-management`, com um commit por task citando o ID.

## Phase 1: Backend

**Goal**: Total, contagem, ordem, edição e exclusão no contrato do [Solutions](solutions.md#contrato-da-api).

- [x] T001 [US1] **Total, contagem e ordem** (Plan, etapa 1): `itemCount` e `total` em `PurchaseResponse` para `create`, `update` e `list`; ordem por data desc ([Solutions, Total e contagem](solutions.md#total-e-contagem-derivados-na-resposta)). Testes de integração e unitários do total (arredondamento por item, itens repetidos) e da ordem. Ajustar os testes existentes sem mudar o que verificam.
- [x] T002 [US2] **Edição no backend**: `PUT /families/me/purchases/{id}` no `PurchaseController` e `PurchaseService.update`, com a matcher no `SecurityConfig` ([Solutions, Edição](solutions.md#edição-put-familiesmepurchasesid)). Testes de integração: campos editáveis, validações da 014, atomicidade, `access_key` e associações preservadas, unidade do produto, isolamento, `404` uniforme e edições concorrentes.
- [x] T003 [US3] **Exclusão no backend**: `DELETE /families/me/purchases/{id}` ([Solutions, Exclusão](solutions.md#exclusão-delete-familiesmepurchasesid)). Testes de integração: itens removidos, produtos, mercado, despensa, lista e associações intactos, reimportação do mesmo cupom aceita, isolamento e `404`; DELETE concorrente com PUT (compra bloqueada com `FOR UPDATE`): resultado excluída por inteiro ou editada por inteiro, sem `500`. Suíte completa do backend verde.

## Phase 2: User Story 1 - Ver total e quantidade de itens (Priority: P1)

**Goal**: Lista com resumo por compra, na ordem do mock.

**Independent Test**: conforme a US1 da [Spec](spec.md).

- [x] T004 [US1] **Lista com resumo** (Plan, etapa 2): `isPurchase` com os campos novos, `sortPurchases`, linha de resumo (data, mercado, "N items", total em R$) no `PurchaseList`, celular a partir de 360 px ([Solutions, Frontend](solutions.md#frontend)). Playwright com mocks para resumo, singular e plural, e ordem. Ajustar testes existentes sem mudar o que verificam.

## Phase 3: User Story 2 - Editar uma compra (Priority: P1)

**Goal**: Corrigir data, mercado e itens.

**Independent Test**: conforme a US2 da [Spec](spec.md).

- [x] T005 [US2] **Edição na tela** (Plan, etapa 3): `PurchaseFormFields` compartilhado, `updatePurchase`, formulário no item com "Save" e "Cancel", regra de unidade trocada e resultados ([Solutions, Frontend](solutions.md#frontend)). Os `purchase-*.spec.ts` seguem verdes sem mudar o que verificam. Playwright com mocks e viewport 360 px: editar e salvar, cancelar, validação, unidade trocada, rejeição, `404`, resultado desconhecido.

## Phase 4: User Story 3 - Excluir uma compra (Priority: P2)

**Goal**: Excluir com confirmação no item.

**Independent Test**: conforme a US3 da [Spec](spec.md).

- [x] T006 [US3] **Exclusão na tela** (Plan, etapa 4): `deletePurchase` e "Delete this purchase?" com "Delete" e "Keep". Playwright com mocks: excluir, manter, `404`, resultado desconhecido.

## Phase 5: Validação e entrega

- [x] T007 [US1, US2, US3] **Validação com backend real** (Plan, etapa 5): Playwright contra o backend real para registrar, editar (total corrigido), excluir, e reimportar um cupom simulado excluído; screenshots de celular (360 px) e desktop da lista, edição e exclusão. Gates locais (backend, frontend, lint, build) verdes e PR para a `develop`.
