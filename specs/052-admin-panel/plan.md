# Implementation Plan: Admin Panel

**Branch**: `spec/052-admin-panel` | **Date**: 2026-12-19 | **Spec**: [spec.md](spec.md)

**Inputs**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

Endpoint `GET /admin/overview` com seis blocos independentes (cache de 10 minutos), registro de logins no banco, policy de leitura na role da Lambda e página "Administração" visível só para admins. Contrato, IAM e testes no [Solutions](solutions.md).

## Technical Context

**Language/Version**: Java e Spring Boot (backend), React e TypeScript (frontend), Terraform (`infra/`).

**Primary Dependencies**: AWS SDK v2 (`cloudwatch`, `lambda`, `budgets`, `url-connection-client`), única dependência nova de produção; sem biblioteca nova no frontend.

**Storage**: tabela `login_event` (migration V21).

**Testing**: testes do backend com fontes AWS falsas, testes de frontend e Playwright (Solutions, Testes).

**Constraints**: custo AWS extra zero e teto de R$ 5 por mês (cache), só leitura, sem dado pessoal na resposta, pt e en, dois temas.

**Scale/Scope**: pacote `admin` e `auth` no backend, `infra/lambda.tf`, `variables.tf`, `deploy.yml` (uma linha), `docs/aws-infrastructure.md`, `frontend/src/pages`, `services`, `layout`, `i18n`.

## Constitution Check

- **Simplicidade e reutilização — PASS**: reaproveita o formato de `AllowedEmails` e os componentes e estilos existentes.
- **Segurança — PASS**: autorização no backend (404 para não admin), IAM só leitura, nenhum dado pessoal exposto.
- **Produto e escopo — PASS**: nada do fora de escopo; sem alertas nem ações.
- **Custo — PASS**: Budgets e Lambda grátis, CloudWatch com cache, sem recurso novo cobrado.
