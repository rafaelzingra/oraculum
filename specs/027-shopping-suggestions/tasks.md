# Tasks: Shopping Suggestions

**Input**: Documentos em `specs/027-shopping-suggestions/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md)

**Organization**: Tarefas por user story. Regras, contrato e decisões ficam na Spec e no Solutions; as tarefas só os referenciam.

**Bloqueio**: as tasks são feitas na `feat/027-shopping-suggestions`, criada a partir da `spec/027-shopping-suggestions` sem esperar merge, com PR único de docs e código (modo autônomo, `docs/workflow.md`). Um commit por task citando o ID. A suíte do backend fica verde a cada task.

## Phase 1: User Story 1 - Ver o que precisa repor (Priority: P1)

**Independent Test**: conforme a US1 da [Spec](spec.md).

- [x] T001 [US1] **Leitura no backend**: extrair de `PantryService` o agrupamento por produto, criar `ShoppingSuggestionService`, a consulta agregada e `GET .../suggestions` ([Solutions, Contrato e Regra](solutions.md#regra)); migration `V4` (tabela `shopping_suggestion_dismissal`, usada pelo filtro de vigência do GET); testes unitários e de integração, com a contagem de SQL do SC-003; suíte do backend verde.
- [x] T002 [US1] **Seção na tela**: tipos, serviço e seção "Suggested" em `ShoppingList.tsx` com nota, motivo e estados; teste Playwright com mocks e ajuste dos mocks da lista.

## Phase 2: User Story 3 - Remover a sugestão (Priority: P1)

- [x] T003 [US3] **Dispensa no backend**: `PUT .../dismissal` e gravação da vigência (tabela criada na T001); testes unitários e de integração.
- [ ] T004 [US3] **"Remove" na tela**: falha mantém a sugestão; testes com mocks.

## Phase 3: User Story 2 - Manter a sugestão (Priority: P1)

- [ ] T005 [US2] **"Keep" na tela**: usa a adição da 012, reconsulta lista e sugestões, e recarrega após o ciclo da 025; testes com mocks.

## Phase 4: Fechamento

- [ ] T006 **Celular e backend real**: sem rolagem horizontal e alvos de 44 px a 360 px; `shopping-suggestions-integration.spec.ts` ([Solutions, Validação](solutions.md#validação)); screenshots no PR.
- [ ] T007 **Status**: marcar a 027 como concluída em `docs/product-vision.md` (tabela de status) ao final do PR.

## Dependências

T001 (cria a migration `V4`) antes de T002 e T003. T003 antes de T004. T002 antes de T004 e T005. T006 por último.
