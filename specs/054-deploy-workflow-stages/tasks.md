# Tasks: Deploy Workflow Stages

**Input**: Documentos em `specs/054-deploy-workflow-stages/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md)

**Organization**: Tarefas por capacidade. Regras ficam na Spec e o desenho no Solutions; as tarefas só os referenciam.

**Bloqueio**: as tasks são feitas na `feat/054-deploy-workflow-stages`, criada a partir da `spec/054-deploy-workflow-stages` sem esperar merge, com PR único de docs e código (modo autônomo, `docs/workflow.md`), um commit por task citando o ID. Sem BLOQUEIO para implementar; o aceite em produção (SC-003) é do Rafael.

## Phase 1: Scripts

- [x] T001 [US1] [US2] **Scripts do deploy separado**: `check-config.sh` por modo, `read-outputs.sh`, `publish-config.sh`, `created` no `ensure-state-bucket.sh`, com os testes, incluindo "código diferente não move o alias" ([Solutions, Scripts](solutions.md#scripts) e [CI e testes](solutions.md#ci-e-testes)).
- [x] T002 [US3] **Detectar áreas**: `changed-areas.sh` com os testes ([Solutions, Disparador](solutions.md#disparador-deployyml)).

## Phase 2: Workflows

- [x] T003 [US2] [US4] **Deploy infra**: `deploy-infra.yml` com jobs, concorrência e summary ([Solutions, Jobs](solutions.md#jobs) e [Summary](solutions.md#summary)).
- [x] T004 [US1] [US4] **Deploy app**: `deploy-app.yml` com jobs, concorrência e summary (mesmas seções).
- [x] T005 [US3] **Disparador**: `deploy.yml` passa a detectar as áreas e chamar os dois em ordem ([Solutions, Disparador](solutions.md#disparador-deployyml) e [Concorrência](solutions.md#concorrência)).

## Phase 3: Fechamento

- [x] T006 **CI, documentação e gates**: `ci.yml` com `actionlint` nos três e os testes novos; `docs/aws-infrastructure.md` (deploy automático, disparo manual, ordem na infra do zero, fila e reexecução); `bash -n`, ShellCheck, `actionlint` e suíte verdes.

## Dependências

T001 antes de T003 e T004; T002 antes de T005; T003 e T004 antes de T005; T006 por último.
