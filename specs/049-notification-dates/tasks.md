# Tasks: Notification Dates

**Input**: Documentos em `specs/049-notification-dates/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md)

**Organization**: Tarefas por user story. Regras e contrato ficam na Spec e no Solutions; as tarefas só os referenciam.

**Bloqueio**: as tasks são feitas na `feat/049-notification-dates`, criada a partir da `spec/049-notification-dates` sem esperar merge, com PR único de docs e código (modo autônomo, `docs/workflow.md`), um commit por task citando o ID. Sem BLOQUEIO: não há insumo externo.

## Phase 1: Datas e ordem (US1, US2)

- [x] T001 [US1] **Dia de referência e rótulo**: `services/notifications.ts` com `day`, `when` e `addedAt` no lugar de `at` e `ago`, títulos sem o dia, textos novos nos dois idiomas, chaves inalteradas ([Solutions, Avisos](solutions.md#avisos-frontendsrcservicesnotificationsts)).
- [x] T002 [US2] **Ordem por proximidade**: ordenação por distância de hoje, desempate por tipo e item da lista mais novo ([Solutions, Ordem](solutions.md#ordem)), com testes de unidade, e ajuste de `NotificationBell` ao novo rótulo.

## Phase 2: Releitura (US3)

- [x] T003 [US3] **Releitura de 5 minutos**: intervalo no `useNotifications` só com a aba visível, silencioso e que mantém os avisos se falhar, via `refresh({ silent: true })` ([Solutions, Releitura](solutions.md#releitura-frontendsrccomponentsusenotificationsts)). O teste fica na T004.

## Phase 3: Fechamento

- [x] T004 **Testes Playwright**: lista com avisos de hoje e de dias seguintes, PT e EN, teste da releitura de 5 minutos com `page.clock` e mocks (aba visível, aba oculta, sem "carregando", falha silenciosa) e ajuste dos testes da 047 afetados.
- [x] T005 **Celular e gates**: 360 px nos dois idiomas, print da lista aberta no PR, `tsc`, lint, testes de unidade e Playwright verdes.

## Dependências

T001 antes de T002; T001 e T002 antes de T004; T003 independente; T005 por último.
