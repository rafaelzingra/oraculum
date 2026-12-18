# Implementation Plan: AWS Infrastructure

**Branch**: `spec/023-aws-infrastructure` | **Date**: 2026-12-13 | **Spec**: [spec.md](spec.md)

**Inputs**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

Terraform em `infra/` para a produção da ADR-002, ponto de entrada da Lambda e profile `lambda` no backend, backup agendado, validação no CI e roteiro de apply. Conforme o [Solutions](solutions.md).

## Technical Context

**Language/Version**: Terraform >= 1.10 com provider AWS 6.x; Java 21 e Spring Boot 3.5.9; GitHub Actions.

**Primary Dependencies**: `aws-serverless-java-container-springboot3` 2.x (só no profile `lambda`).

**Storage**: S3 (SPA, backups, estado) e Neon PostgreSQL; sem mudança de schema.

**Testing**: `terraform fmt`/`validate` no CI, empacotamento `lambda`, teste unitário do handler e as suítes existentes; aplicação real é aceite manual pós-merge.

**Constraints**: teto de R$ 5 por mês, sem VPC, sem segredo no repositório, desenvolvimento local inalterado.

**Scale/Scope**: um ambiente de produção para uma família.

## Constitution Check

- **Simplicidade e reutilização — PASS**: recursos mínimos da ADR-002; Neon manual em vez de provider extra.
- **Segurança — PASS**: bucket privado, OAC, SSM SecureString, OIDC sem chave de longa duração, menor privilégio; risco da Function URL registrado (K3).
- **Produto e escopo — PASS**: sem dev na AWS, VPC, HA nem deploy contínuo.
- **Custo — PASS**: budget existente fora do Terraform, cota de 10 execuções simultâneas da conta (sem reserva), retenção de logs e backups; menos de US$ 0,10 por mês só com cotas sem prazo.
- **Governança — PASS**: modo autônomo, `feat/023-aws-infrastructure` com PR único; `apply` e comandos AWS ficam com o Rafael; a ADR-002 e o Product Vision foram revistos pelo Rafael em 2026-12-15 (conta nova, `us-east-1`, budget existente).

## Estratégia de Execução

### Etapa 1 — Lambda no backend (US3)

Handler, profile `lambda` e propriedade de saúde ([Solutions, Lambda](solutions.md#lambda)).

### Etapa 2 — Terraform (US1, US2, US4)

Base, frontend, CloudFront, Lambda, SSM e backup (sem recurso de Budgets: o budget existe fora do Terraform) ([Solutions, Recursos](solutions.md#recursos-terraform)).

### Etapa 3 — Backup, CI e documentação

Workflow, job de validação e `docs/aws-infrastructure.md` ([Solutions, Backup](solutions.md#backup)).

## Ordem de Integração

Handler antes do Terraform (a Lambda precisa do zip). CI de validação junto com o Terraform, para o PR já ser verificado. O apply real é posterior ao merge e feito pelo Rafael (T009); o PR depende só da entrega automática.
