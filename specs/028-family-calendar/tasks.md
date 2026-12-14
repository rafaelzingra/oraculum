# Tasks: Family Calendar

**Input**: Documentos em `specs/028-family-calendar/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md)

**Organization**: Tarefas por user story. Regras, decisões e contrato ficam na Spec e no Solutions; as tarefas só os referenciam.

**Bloqueio**: as tasks são feitas na `feat/028-family-calendar`, criada a partir da `spec/028-family-calendar` sem esperar merge, com PR único de docs e código (modo autônomo, `docs/workflow.md`), um commit por task citando o ID. Sem BLOQUEIO: a configuração local do Google foi feita pelo Rafael (2026-12-13), e T010 é aceite depois do merge.

## Phase 1: User Story 1 - Conectar (Priority: P1)

**Independent Test**: conforme a US1 da [Spec](spec.md).

- [x] T001 [US1] **Dados e cifra**: tabelas na migration `backend/src/main/resources/db/migration/V6__family_calendar.sql`, serviço de cifra AES-GCM com `CALENDAR_TOKEN_KEY` e propriedades em `application.properties`; repasse de `GOOGLE_CALENDAR_REDIRECT_URI` e `CALENDAR_TOKEN_KEY` no `compose.yaml` e conferência de que `.env.example` lista só o nome da variável ([Solutions, Dados](solutions.md#dados-migration-v6__family_calendarsql)); emissão do `state` com `purpose=calendar-state` em `JwtService` e rejeição dessa finalidade em `parseToken` e no `JwtAuthenticationFilter`. Testes unitários, incluindo `state` rejeitado como sessão e JWT de sessão rejeitado como `state`.
- [x] T002 [US1] **Cliente Google** (`GoogleCalendarClient` e implementação real com `RestTemplate`) e implementação simulada para testes ([Solutions, Google](solutions.md#google-googlecalendarclient-interface)).
- [x] T003 [US1] **Conexão**: `GET /calendar`, `connect`, `callback`, `DELETE`, `state` próprio (`purpose=calendar-state`), regras do `SecurityConfig` (callback `permitAll`, demais `authenticated()`), reconexão com upsert e limpeza dos compartilhamentos, estado `reconnectRequired` (token nulo), e compartilhamento inclusive tardio e `notShared` ([Solutions, Fluxo e Contrato](solutions.md#fluxo)). Testes de integração do Solutions, Validação: 401 sem cookie, callback sem `state` válido, JWT de sessão como `state`, reconexão e `reconnectRequired` em `GET /calendar`, usuário que saiu da família antes do callback não altera a conexão, callback com `error` do Google sem gravação e 503 de `connect` sem configuração.

## Phase 2: User Stories 2 e 3 - Ver e criar (Priority: P1)

- [x] T004 [US2] **Listar eventos** (`GET .../events`) com validação de intervalo e erros 404, 409 e 502. Testes, incluindo o do SC-003: exatamente uma `events.list` no Google simulado e nenhum evento gravado ([Solutions, Validação](solutions.md#validação)).
- [x] T005 [US3] **Criar evento** (`POST .../events`) com validações e lembrete de 30 minutos. Testes, incluindo isolamento entre famílias e ausência do token em respostas e logs.

## Phase 3: Frontend

- [x] T006 [US1] **Rota, serviço e conexão**: item "Calendar" do menu, seção `#calendar`, leitura e limpeza de `calendarConnected`/`calendarError`, `services/calendar.ts`, convite, retorno do callback, reconectar e "Disconnect"; mensagem do 503 `CALENDAR_NOT_CONFIGURED` ([Solutions, Frontend](solutions.md#frontend)). Teste Playwright com mocks, incluindo o 503 e `calendarError`.
- [x] T007 [US2] **Mês e dia**: grade, "Today", navegação, marcas, painel do dia, estados vazio e erro, eventos de vários dias, a partir de `calendar.png`. Teste Playwright, com a asserção do SC-003: uma única requisição `events` por mês exibido.
- [x] T008 [US3] **Formulário "+ Event"** com dia inteiro, validações e erro do Google. Teste Playwright.

## Phase 4: Fechamento

- [x] T009 **Celular e gates**: 360 px sem rolagem horizontal, alvos de 44 px, screenshots no PR, suítes do backend e do frontend verdes.
- [ ] T010 **Aceite real pelo Rafael, depois do merge** (não bloqueia a implementação nem o PR): no ambiente local, já configurado no Google Cloud, conectar, criar evento e conferir em dois usuários; verifica SC-002 e o tempo do SC-003 ([Spec](spec.md)). Em produção, repetir quando a 023 existir (redirect de produção e chave no Terraform/Lambda). O PR só lista este aceite como pendente; a task fica desmarcada até o Rafael confirmar.

## Dependências

T001 e T002 antes de T003; T003 antes de T004 e T005; backend (T001 a T005) antes de T006 a T008. T009 e T010 por último.
