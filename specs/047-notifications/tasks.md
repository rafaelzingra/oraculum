# Tasks: Notifications

**Input**: Documentos em `specs/047-notifications/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md)

**Organization**: Tarefas por user story. Regras e contrato ficam na Spec e no Solutions; as tarefas só os referenciam.

**Bloqueio**: as tasks são feitas na `feat/047-notifications`, criada a partir da `spec/047-notifications` sem esperar merge, com PR único de docs e código (modo autônomo, `docs/workflow.md`), um commit por task citando o ID. Sem BLOQUEIO: não há insumo externo.

## Phase 1: Backend (US3, US1)

- [x] T001 [US3] **Migration e autor do item**: V16 com `added_by`, `added_at` e `notification_read`; `insertIfMissing` grava autor e data; item da lista devolve `addedAt`, `addedByMe`, `addedByEmail` ([Solutions, Contrato e Banco](solutions.md#contrato-de-api)).
- [ ] T002 [US1] **Leituras por pessoa**: pacote `notification` com `GET` e `PUT /users/me/notification-reads`, validações, limpeza de 30 dias só de `event:`, `special:`, `bill:` e `list:` (teste: `pantry:` lido continua lido), mensagem nos dois idiomas, testes de integração ([Solutions](solutions.md#leituras)).

## Phase 2: Avisos (US2, US3)

- [ ] T003 [US2] **Montador de avisos**: `services/notifications.ts` com a tabela de tipos, janela, chaves (evento de vários dias lido hoje continua lido amanhã), `at`, ordem, fusão da sugestão e falha isolada por leitura, mais testes de unidade ([Solutions, Avisos](solutions.md#avisos-frontend-servicesnotificationsts-puro-e-testável)).
- [ ] T004 [US3] **Atualização e lido**: carregar ao abrir o app, ao voltar à aba e ao abrir o painel, descartando respostas antigas; marcar lido otimista com desfazer em falha; "Marcar todos" em lotes de 200 (teste com mais de 200 não lidos).

## Phase 3: Sino (US1)

- [ ] T005 [US1] **Sino e painel**: `NotificationBell` no lugar do botão desativado, selo (9+), painel com fechamento por fora e Esc, avisos como links, "Marcar todos", estados vazio, carregando e erro, textos nos dois idiomas, remover `nav.notifications_unavailable` ([Solutions, Sino e painel](solutions.md#sino-e-painel-layoutlayoutstsx-componentsnotificationbelltsx-appcss)).

## Phase 4: Fechamento

- [ ] T006 **Testes Playwright**: cenários do Solutions (Validação) e ajuste dos testes que esperam o sino desativado.
- [ ] T007 **Celular e gates**: 360 px nos dois idiomas, alvos de 44 px, prints do sino com número e da lista aberta no PR, suíte do backend, `tsc`, lint e Playwright verdes.

## Dependências

T001 antes de T003; T002 antes de T004; T003 e T004 antes de T005; T005 antes de T006; T007 por último.
