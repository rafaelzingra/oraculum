# Tasks: Event Icons

**Input**: Documentos em `specs/059-event-icons/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md)

**Organization**: Tarefas por user story. Regras ficam na Spec e o desenho no Solutions; as tarefas só os referenciam.

**Bloqueio**: as tasks são feitas na `feat/059-event-icons`, criada a partir da `spec/059-event-icons` sem esperar merge, com PR único de docs e código (modo autônomo, `docs/workflow.md`), um commit por task citando o ID. Sem BLOQUEIO para escrever e implementar; o aceite com o Google real (SC-004) é do Rafael.

## Phase 1: Backend (US1, US3)

- [x] T001 [US1] **Emoji no compromisso**: lista fixa, `emoji` em `CalendarEvent`, `NewEvent` e `EventResponse`, leitura, `createEvent` e `patchEvent` só com a chave `emoji`, validação no `POST` e no `PUT`, fake do Google e testes ([Solutions, Backend](solutions.md#backend-módulo-calendar)).
- [x] T002 [US3] **Emoji dos feriados**: `emoji` em `Holiday` e `SpecialDateResponse`, tabela e genérico, testes ([Solutions, Emojis dos feriados](solutions.md#emojis-dos-feriados)).

## Phase 2: Frontend (US1, US2, US3)

- [ ] T003 [US2, US3] **Emoji nos itens**: tipos e serviço, `eventEmoji` com emoji do dado, `agenda.ts`, `dashboard.ts`, `AgendaItem`, `CalendarEventItem` (janela do dia) e escolha do emoji do dia do mês, com testes unitários ([Solutions, Frontend](solutions.md#frontend)).
- [ ] T004 [US1] **Grade de emojis**: `EventEmojiPicker` e `eventEmojis.ts` no `CalendarEventForm` (criar e editar), textos pt e en, teste de paridade da lista com o backend ([Solutions, Frontend](solutions.md#frontend)).

## Phase 3: Fechamento

- [ ] T005 **Testes e gates**: Playwright dos casos do Solutions e ajuste dos specs `cozy-visual` e `cozy-components` (feriado sem emoji = 🎉, 🎄 só no Natal com `emoji`) e dos que mockam evento e data especial; paridade pt/en e `no-literal-text`; contraste e 360 px nos dois temas; prints de celular do PR (lista na Spec, seção Interface); suíte do backend, `tsc`, lint e Playwright verdes.

## Dependências

T001 antes de T003 e T004; T002 antes de T003; T005 por último.
