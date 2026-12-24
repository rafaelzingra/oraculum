# Implementation Plan: Deploy Workflow Stages

**Branch**: `spec/054-deploy-workflow-stages` | **Date**: 2026-12-21 | **Spec**: [spec.md](spec.md)

**Inputs**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

Dividir o deploy da 024 em Deploy infra e Deploy app, com um disparador por área no merge. Detalhes no [Solutions](solutions.md).

## Technical Context

**Language/Version**: GitHub Actions e Bash.

**Primary Dependencies**: actions já usadas, mais `upload-artifact` (já no `ci.yml`) e `download-artifact` na versão estável atual.

**Storage**: estado do Terraform existente; sem migration.

**Testing**: `node:test` dos scripts, ShellCheck, `actionlint`.

**Constraints**: sem custo, serviço ou permissão nova; segredos fora de outputs, logs, summary e artifacts.

**Scale/Scope**: três workflows, `scripts/deploy/`, `ci.yml` (job `deploy_scripts`) e `docs/aws-infrastructure.md`.

## Constitution Check

- **Simplicidade e reutilização — PASS**: reaproveita passos e scripts da 024.
- **Segurança — PASS**: mesma role e trust; segredos só nos jobs que precisam.
- **Produto e escopo — PASS**: nada do fora de escopo.
- **Custo — PASS**: só minutos de runner.
- **Governança — PASS**: nenhum agente roda `apply` ou `aws`; decisões do Grill para revisão do Rafael.

## Estratégia de Execução

1. Scripts e testes, sem tocar no workflow em uso.
2. Os dois workflows reutilizáveis e o disparador, que substitui o conteúdo do `deploy.yml`.
3. CI, documentação e gates.

## Validação real (Rafael)

No release para a `main`, o merge desta feature não muda `infra/`, `backend/` nem `frontend/` por si só: disparar à mão o Deploy infra e depois o Deploy app (SC-003). Se o release levar outras features, o disparador roda as áreas alteradas. Rollback desta feature: reverter o commit restaura o workflow único.

## Riscos

Os do [Grill](grill.md#riscos).
