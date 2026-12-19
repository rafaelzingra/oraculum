# Tasks: Admin Panel

**Input**: Documentos em `specs/052-admin-panel/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md)

**Organization**: Tarefas por user story. Regras ficam na Spec e o desenho no Solutions; as tarefas só os referenciam.

**Bloqueio**: as tasks são feitas na `feat/052-admin-panel`, criada a partir da `spec/052-admin-panel` sem esperar merge, com PR único de docs e código (modo autônomo, `docs/workflow.md`), um commit por task citando o ID. Sem BLOQUEIO. Para o painel aparecer em produção o Rafael cadastra o secret `ADMIN_EMAILS` no GitHub (aceite, não impede o código).

## Phase 1: Acesso e registro (US2, US3)

- [x] T001 [US3] **Registro de logins**: migration `V21__login_event.sql`, `LoginEventRepository` e gravação nos dois logins com sucesso, sem quebrar o login se a gravação falhar ([Solutions, Backend](solutions.md#backend)); testes.
- [x] T002 [US2] **Admin**: `AdminEmails`, checagem 404 para não admin, `SecurityConfig` e campo `admin` no `/auth/me` ([Contrato](solutions.md#contrato-de-api)); testes de 401, 404 e lista vazia.

## Phase 2: Painel no backend (US1)

- [x] T003 [US1] **Infra**: variável `admin_emails`, variáveis de ambiente, `/admin/*` em `api_path_patterns` (`infra/cdn.tf`), policy de leitura da role e linha do `deploy.yml` ([Solutions, Infra](solutions.md#infra-terraform-aplicado-pelo-deploy-da-024)); `terraform fmt` e `validate`; atualizar `docs/aws-infrastructure.md`.
- [x] T004 [US1] **Fontes e blocos**: SDK da AWS, fontes (deploy, métricas, orçamento, acessos), `AdminCache`, `AdminOverviewService` e `GET /admin/overview` com blocos independentes; testes com fontes falsas, incluindo falha parcial e "sem dados".

## Phase 3: Tela (US1)

- [x] T005 [US1] **Página**: `services/admin.ts`, `AdminPage` com um card por bloco, rota `/administracao` e menu só para admin, prefixo `/admin` no proxy do Vite (`vite.config.ts`) e checagem de que `/admin/overview` chega à API, sem HTML ([Testes](solutions.md#testes)), textos pt e en, dois temas, celular e desktop ([Interface](spec.md#interface)); testes de frontend e Playwright.

## Phase 4: Fechamento

- [x] T006 **Gates**: suíte do backend, `tsc`, lint, Playwright e `terraform validate` verdes; conferir SC-001 a SC-003; prints de celular e desktop e tamanho do zip da Lambda no PR; nota no PR sobre o secret `ADMIN_EMAILS` e a conferência das métricas `Url*` no primeiro deploy.

## Dependências

T001 e T002 em qualquer ordem; T003 e T004 depois de T002; T005 depois de T004; T006 por último.
