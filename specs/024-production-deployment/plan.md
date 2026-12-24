# Implementation Plan: Production Deployment

**Branch**: `spec/024-production-deployment` | **Date**: 2026-12-18 | **Spec**: [spec.md](spec.md)

**Inputs**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

Código de proteção no backend (login sem estado, header de origem, limite de login), headers de segurança no CloudFront, scripts e workflow de deploy, validação no CI e documentação, conforme o [Solutions](solutions.md).

## Technical Context

**Language/Version**: Java 21 / Spring Boot 3.5.9, Terraform >= 1.10, bash, GitHub Actions, Node 24 (frontend e testes de scripts).

**Storage**: Neon PostgreSQL; uma tabela nova (`login_attempt`, migration V19).

**Testing**: suítes do backend, Playwright, `terraform validate`, `actionlint`, `shellcheck`, testes dos scripts; deploy real é aceite manual.

**Constraints**: nenhum recurso AWS novo, nenhum segredo em arquivo, agentes sem `apply` nem `aws`, modo local inalterado.

**Scale/Scope**: um ambiente, uma família.

## Constitution Check

- **Simplicidade e reutilização — PASS**: `state` segue o padrão JWT da 028; política de headers gerenciada; contador no banco já existente em vez de serviço novo.
- **Segurança — PASS**: OIDC só da `main`, `TF_VAR_*` mascarados, header de origem conferido, limite de login, headers de segurança; risco do `apply` sem `plan` revisado registrado (K2).
- **Produto e escopo — PASS**: nada de promoção, deploy sem indisponibilidade nem rollback automático.
- **Custo — PASS**: sem recurso novo; Actions gratuito.
- **Governança — PASS**: modo autônomo, `feat/024-production-deployment` com PR único; `apply` só pelo workflow na `main`.

## Estratégia de Execução

### Etapa 1 — Proteções no backend (US2, US3)

`state` do login, filtro de origem, migration e limite de login ([Solutions](solutions.md#login-google-sem-estado)). Independente do resto.

### Etapa 2 — Headers no CloudFront (US3)

Política gerenciada em `infra/cdn.tf`.

### Etapa 3 — Workflow e scripts (US1)

Scripts primeiro (com testes), depois `deploy.yml` chamando-os ([Solutions, Workflow](solutions.md#workflow)).

### Etapa 4 — CI e documentação

`shellcheck`, `actionlint` e testes dos scripts no CI; `docs/aws-infrastructure.md`.

## Ordem de Integração

Etapas 1 e 2 antes da 3: o primeiro deploy já sobe o backend protegido, e o filtro de origem só passa a valer com `ORIGIN_SECRET` preenchido (já preenchido pela 023). A migration V19 roda no primeiro deploy, antes de a Lambda ser publicada. Riscos técnicos: permissão da role (K1) e `apply` automático (K2), tratados no [Grill](grill.md#riscos).
