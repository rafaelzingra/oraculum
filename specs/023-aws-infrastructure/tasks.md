# Tasks: AWS Infrastructure

**Input**: Documentos em `specs/023-aws-infrastructure/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md)

**Organization**: Tarefas por user story. Regras e decisões ficam na Spec e no Solutions; as tarefas só os referenciam.

**Bloqueio**: nenhum recurso AWS é criado sem aprovação do Rafael, com o custo estimado (Product Vision, Feature 023). As tasks são feitas na `feat/023-aws-infrastructure`, criada a partir da `spec/023-aws-infrastructure` sem esperar merge, com PR único de docs e código (modo autônomo, `docs/workflow.md`). Um commit por task citando o ID. O modo autônomo não roda `terraform apply` nem comandos `aws`: T009 é do Rafael, depois do merge.

## Phase 1: User Story 3 - Backend na Lambda (Priority: P1)

**Independent Test**: conforme a US3 da [Spec](spec.md).

- [x] T001 [US3] **Handler e pacote** (Plan, etapa 1): `StreamLambdaHandler`, profile Maven `lambda` com o zip, `management.health.db.enabled` por variável ([Solutions](solutions.md#lambda)). Teste unitário do handler; `./mvnw -Plambda package` gera o zip; suítes e Playwright seguem verdes e o modo local não muda.

## Phase 2: User Stories 1, 2 e 4 - Terraform (Priority: P1/P2)

- [x] T002 [US1] **Base**: `infra/` com versions, backend S3, variáveis, saídas, `default_tags`, `.gitignore` e lock file ([Solutions](solutions.md#estrutura)).
- [x] T003 [US2] **Frontend e CloudFront** (FR-003, FR-004): `frontend.tf` e `cdn.tf` com os quatro behaviors `/auth/*`, `/families*`, `/users/*`, `/actuator/*` ([Solutions](solutions.md#recursos-terraform)).
- [x] T004 [US3] **Lambda e SSM** (FR-002, FR-005, FR-009): `lambda.tf` e `ssm.tf`.
- [x] T005 [US4] **Backup** (FR-007, FR-008): sem recurso de Budgets (o budget existe fora do Terraform); `backup.tf` (OIDC existente por `github_oidc_provider_arn`) e `.github/workflows/db-backup.yml` ([Solutions](solutions.md#backup)).

## Phase 3: Fechamento

- [x] T006 **CI**: job `terraform_validate` (FR-010) no gate (`needs` do `results`, `fullJobs` e relatório em `scripts/ci/check-results.mjs`, testes em `scripts/ci/tests`) e `terraform fmt`/`validate` locais verdes ([Solutions](solutions.md#ci)).
- [x] T007 **Documentação**: `docs/aws-infrastructure.md` (FR-011, incluindo OIDC existente e publicação e troca do alias pela CLI no passo 2) e link em `docs/local-development.md`.

## Aceite pós-merge (fora do PR)

- [x] T009 **Movida para a Feature 024** (escolha do Rafael, 2026-12-18): o primeiro deploy pelo workflow da 024 é este aceite. Texto original: **Aceite no ambiente (Rafael, BLOQUEIO)**: bootstrap do estado, Neon, `tfvars`, apply em dois passos, SPA e zip, migrations, checagens (incluindo 401 sem HTML em `/users/me/notification-reads` sem cookie) e backup manual, este só com o workflow na `main` (SC-002, SC-003; [Solutions, Testes e Validação](solutions.md#testes-e-validação)). Registrar o resultado em PR ou issue; não bloqueia o merge. **Aceito em 2026-12-18 pelo T006 da 024** ([resultado](../024-production-deployment/tasks.md#aceite-pós-merge-fora-do-pr)).

## Dependências

T001 antes de T004. T002 antes de T003 a T005. T006 e T007 depois de T005. T009 é pós-merge e independente.
