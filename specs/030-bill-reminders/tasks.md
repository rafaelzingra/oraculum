# Tasks: Bill Reminders

**Input**: Documentos em `specs/030-bill-reminders/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md)

**Organization**: Tarefas por user story. Regras, decisões e contrato ficam na Spec e no Solutions; as tarefas só os referenciam.

**Bloqueio**: as tasks são feitas na `feat/030-bill-reminders`, criada a partir da `spec/030-bill-reminders` sem esperar merge, com PR único de docs e código (modo autônomo, `docs/workflow.md`), um commit por task citando o ID. Sem BLOQUEIO: nenhum insumo externo.

## Phase 1: Backend (Priority: P1)

- [x] T001 [US1] **Dados e criação**: migration `V7__bill_reminder.sql`, pacote `billreminder`, `POST` e `GET`, regras do `SecurityConfig` por método, validações e limite de 100 com trava da família ([Solutions, Dados e Contrato](solutions.md#dados-migration-v7__bill_remindersql)). Testes do Solutions, Validação: validações, 409, ordenação, rota sem cookie, métodos negados, concorrência no limite e isolamento entre famílias.
- [ ] T002 [US3] **Alterar e excluir**: `PUT` e `DELETE` com 404 para conta de outra família. Testes de integração.

## Phase 2: Frontend

- [ ] T003 [US2] **Ocorrências**: `billDay` e o mapa dia para contas em `calendarDates.ts`; tipos. Teste unitário do SC-002 ([Solutions, Ocorrência](solutions.md#ocorrência-frontend)).
- [ ] T004 [US1] **Cadastro**: `services/billReminders.ts`, `BillReminderForm`, botão "+ Bill", erros de validação, de limite e de falha. Teste Playwright com mocks.
- [ ] T005 [US2] **Calendário**: marcas na grade, contas no painel do dia com rótulo "Bill", contas dos meses vizinhos, contas visíveis com erro nos eventos, uma leitura da lista por abertura (SC-003), falha da leitura da lista com mensagem e "Try again" que relê só a lista sem afetar a grade. Teste Playwright.
- [ ] T006 [US3] **Seção "Bills"**: lista com "Delete" com confirmação e estado vazio; "Edit" com `BillReminderForm` em modo edição, `PUT`, atualização do estado local e erros 400 e 404. Teste Playwright.

## Phase 3: Fechamento

- [ ] T007 **Celular e gates**: 360 px sem rolagem horizontal, alvos de 44 px, screenshots no PR, suítes do backend e do frontend verdes.

## Dependências

T001 antes de T002; backend (T001 e T002) antes de T004 a T006; T003 antes de T005. T007 por último.
