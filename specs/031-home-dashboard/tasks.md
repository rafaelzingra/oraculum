# Tasks: Home Dashboard

**Input**: Documentos em `specs/031-home-dashboard/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md)

**Organization**: Tarefas por user story. Regras, decisões e contrato ficam na Spec e no Solutions; as tarefas só os referenciam.

**Bloqueio**: as tasks são feitas na `feat/031-home-dashboard`, criada a partir da `spec/031-home-dashboard` sem esperar merge, com PR único de docs e código (modo autônomo, `docs/workflow.md`), um commit por task citando o ID. Sem BLOQUEIO: não há insumo externo.

## Phase 1: User Story 1 - Resumo da família (Priority: P1)

**Independent Test**: conforme a US1 da [Spec](spec.md).

- [x] T001 [US1] **Dados e utilitários**: `services/dashboard.ts` com as quatro leituras em paralelo e resultado por bloco, derivações (contagens, `buildInsights` do mês) e utilitário de rótulos de data e horário ([Solutions, Contrato e Frontend](solutions.md#contrato-de-api)). Testes unitários, incluindo `completed` fora da contagem, evento em curso como "Today" e dia inteiro com `end` exclusivo.
- [x] T002 [US1] **Tela**: `DashboardPage.tsx` com quatro cartões, bloco "Next events" e estados por bloco (carregando, zero, erro com "Try again" só do bloco, "Not connected", "Reconnect"), a partir de `dashboard.png` e sem os itens fora do mock aproveitável ([Solutions, Frontend](solutions.md#frontend)).
- [ ] T003 [US1] **Navegação e tela inicial**: vista `#dashboard` em `App.tsx` e `Layouts.tsx`, item "Dashboard" habilitado com família, abertura e pós-login no dashboard (sem família, "Family"); ajuste dos testes existentes que assumem "Family" como tela inicial (Grill K1).

## Phase 2: User Story 2 - Ir para a origem (Priority: P2)

- [ ] T004 [US2] **Links**: cartões e "View calendar" como links por hash para Calendar, Shopping, Pantry e Insights.

## Phase 3: Fechamento

- [ ] T005 **Testes Playwright** com mocks cobrindo o Solutions, Validação: quatro valores, zero, variação, SC-002 (igual ao Insights), 404 e 409 do calendário, falha parcial e "Try again" (SC-003), uma requisição a cada rota (shopping-list, pantry, purchases, calendar/events) e nenhuma a `/calendar` ou `/connect` (SC-005), links, usuário sem família.
- [ ] T006 **Celular e gates**: 360 px sem rolagem horizontal, alvos de 44 px, screenshots no PR, suítes do backend (sem alteração) e do frontend verdes.

## Dependências

T001 antes de T002; T002 e T003 antes de T004; T005 e T006 por último.
