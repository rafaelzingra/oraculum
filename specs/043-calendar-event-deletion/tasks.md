# Tasks: Calendar Event Deletion

**Input**: Documentos em `specs/043-calendar-event-deletion/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md)

**Organization**: Tarefas por user story. Regras, decisões e contrato ficam na Spec e no Solutions; as tarefas só os referenciam.

**Bloqueio**: as tasks são feitas na `feat/043-calendar-event-deletion`, criada a partir da `spec/043-calendar-event-deletion` sem esperar merge, com PR único de docs e código (modo autônomo, `docs/workflow.md`), um commit por task citando o ID. Sem BLOQUEIO: não há insumo externo; a T006 é o aceite real do Rafael.

## Phase 1: User Story 1 - Apagar um evento (Priority: P1)

**Independent Test**: conforme a US1 da [Spec](spec.md).

- [x] T001 [US1] **Backend**: `deleteEvent` no `GoogleCalendarClient`, `GoogleCalendarRestClient` (404/410 como sucesso, `sendUpdates=none`) e fake de teste; `CalendarService.deleteEvent` e `DELETE /families/me/calendar/events/{eventId}` com validação do `eventId` ([Solutions, Contrato e Backend](solutions.md#contrato-de-api)). Testes de integração e do client REST conforme a Validação.
- [ ] T002 [US1] **Serviço e tela**: `deleteCalendarEvent` em `services/calendar.ts` e "Delete" com confirmação inline no painel do dia, removendo o evento de todos os meses carregados sem reler ([Solutions, Frontend](solutions.md#frontend)).

## Phase 2: User Story 2 - Falhas claras (Priority: P2)

- [ ] T003 [US2] **Erros na tela**: mensagem "Could not delete the event. Try again." mantendo o evento, 409 levando a reconectar, 401/403 como nas outras telas, botão desabilitado durante a chamada.

## Phase 3: Fechamento

- [ ] T004 **Testes Playwright** com mocks cobrindo o Solutions, Validação: cancelar, confirmar, sumir da lista e da grade sem nova leitura (SC-001), evento de vários dias, recusa, 409.
- [ ] T005 **Celular e gates**: 360 px sem rolagem horizontal, alvos de 44 px, screenshots no PR, suítes do backend e do frontend verdes (inclui regressão da 028 e 030).
- [ ] T006 **Aceite real (Rafael)**: com o Google real, apagar pelo app um evento criado pelo app e um criado direto no Google, e conferir no Google (SC-005); registrar no PR.

## Dependências

T001 antes de T002; T002 antes de T003; T004 a T006 por último.
