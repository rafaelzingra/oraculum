# Tasks: Calendar Day Window

**Input**: Documentos em `specs/057-calendar-day-window/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md)

**Organization**: Tarefas por user story. Regras ficam na Spec e o desenho no Solutions; as tarefas só os referenciam.

**Bloqueio**: as tasks são feitas na `feat/057-calendar-day-window`, criada a partir da `spec/057-calendar-day-window` sem esperar merge, com PR único de docs e código (modo autônomo, `docs/workflow.md`), um commit por task citando o ID. Sem BLOQUEIO para escrever e implementar; o aceite com o Google real (SC-004) é do Rafael.

## Phase 1: Backend (US2, US3)

- [x] T001 [US2] **Leitura e cliente Google**: `description` e `done` em `CalendarEvent` e `EventResponse`, `patchEvent` e `setDone` em `GoogleCalendarClient`, `GoogleCalendarRestClient` e `FakeGoogleCalendarClient`, com teste do cliente REST ([Solutions, Backend](solutions.md#backend-módulo-calendar)).
- [x] T002 [US2, US3] **Rotas**: `PUT /events/{eventId}`, `PATCH /events/{eventId}/done`, `EVENT_NOT_FOUND`, mensagens pt/en e testes de integração ([Solutions, Contrato de API](solutions.md#contrato-de-api)).

## Phase 2: Janela e lista (US1, US2)

- [x] T003 [US1] **Janela do dia**: `CalendarDayDialog` (foco preso e devolvido, Esc, fora, X, voltar do celular, folha embaixo e centralizada), tocar no dia abre, saem o card do dia e o formulário solto ([Solutions, Frontend](solutions.md#frontend)).
- [ ] T004 [US1, US2] **Lista e ações**: linhas do dia com aniversários, feriados e contas, `CalendarEventItem` com caixinha otimista, descrição, lápis, lixeira (043) e deslizar só com toque, `types` e `services/calendar.ts` ([Solutions, Frontend](solutions.md#frontend)).

## Phase 3: Formulários (US3)

- [ ] T005 [US3] **Criar e editar na janela**: `CalendarEventForm` com `event` opcional, formulário de conta na janela, atualização em memória sem recarregar o mês, mudança de dia, recusa e evento sumido ([Solutions, Frontend](solutions.md#frontend)).

## Phase 4: Página e fechamento (US4)

- [ ] T006 [US4] **Menos cards**: próximos em linhas no card do mês, contas recolhidas, nota de rodapé de conexão e alertas só quando existem ([Solutions, Frontend](solutions.md#frontend)).
- [ ] T007 [US2] **Feito fora dos avisos**: `buildUpcoming` e `notifications.ts` ignoram compromisso feito, com testes unitários.
- [ ] T008 **Testes e gates**: Playwright dos casos do Solutions e ajuste dos specs que mockam eventos ou usavam o card do dia; paridade pt/en e `no-literal-text`; contraste e 360 px nos dois temas; prints de celular do PR (lista no Spec, seção Interface); suíte do backend, `tsc`, lint e Playwright verdes.

## Dependências

T001 antes de T002; T002 antes de T004 e T005; T003 antes de T004; T004 antes de T005; T006 e T007 depois de T004; T008 por último.
