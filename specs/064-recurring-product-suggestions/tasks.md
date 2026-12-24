# Tasks: Recurring Product Suggestions

**Input**: Documentos em `specs/064-recurring-product-suggestions/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md)

**Organization**: Tarefas por user story. Regras ficam na Spec e o desenho no Solutions; as tarefas só os referenciam.

**Bloqueio**: as tasks são feitas na `feat/064-recurring-product-suggestions`, criada a partir da `spec/064-recurring-product-suggestions` sem esperar merge, com PR único de docs e código (modo autônomo, `docs/workflow.md`), um commit por task citando o ID. Sem insumo externo pendente.

## Phase 1: Backend (US1, US2)

- [x] T001 [US2] **Dados**: migration `V22` e marcador de finalização em `finishCycle`; `saveDismissal` grava `dismissed_at` ([Solutions, Dados](solutions.md#dados)).
- [x] T002 [US1] [US2] **Regra**: "compra sempre", dispensa e "ainda tenho" vigentes, razão `recurring` e ordem no `ShoppingSuggestionService`/`Repository`, com os testes unitários e de integração do Solutions, incluindo contagem constante de SQL ([Solutions, Regra](solutions.md#regra)).

## Phase 2: Frontend (US1, US3)

- [x] T003 [US1] **Razão e sino**: validador aceita `recurring`; `buildNotifications` ignora essa razão; texto novo da seção em pt e en ([Solutions, Frontend](solutions.md#frontend)).
- [x] T004 [US3] **Manter todas**: botão e fluxo em `ShoppingList.tsx`, chaves pt e en ([Solutions, Frontend](solutions.md#frontend)).

## Phase 3: Fechamento

- [x] T005 **Testes e gates**: Playwright com mocks e com backend real do Solutions e ajuste dos specs da 027 e 047 afetados; paridade pt/en e `no-literal-text`; 360 px e dois temas; prints em 360 px e 1440 px com muitas sugestões; `tsc`, lint e suítes verdes.

## Dependências

T001 antes de T002; T003 e T004 depois de T002 (independentes entre si); T005 por último.
