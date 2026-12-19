# Implementation Plan: Production Security Review

**Branch**: `spec/056-production-security-review` | **Date**: 2026-12-19 | **Spec**: [spec.md](spec.md)

**Inputs**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

Revisar os 11 itens de segurança com sondagem leve em produção e verificação profunda local, registrar em `security-review.md` e corrigir críticos e altos com teste. Método e limites no [Solutions](solutions.md).

## Technical Context

**Language/Version**: Java e Spring Boot (backend), Terraform (`infra/`), shell para sondagens.

**Primary Dependencies**: nenhuma dependência de produção nova. Ferramentas externas gratuitas rodadas à parte (ZAP baseline, gitleaks, OSV-Scanner, `npm audit`).

**Storage**: nenhum.

**Testing**: teste de integração de isolamento entre famílias e testes de regressão de cada correção; suíte atual do backend, `tsc`, lint e Playwright.

**Constraints**: sem custo extra (teto R$ 5 por mês), sem carga em produção, sem dado real alterado, relatório sem segredo.

**Scale/Scope**: `backend/.../auth`, controllers com endpoints autenticados, `infra/*.tf`, `.github/workflows/`, specs/056.

## Constitution Check

- **Simplicidade e reutilização — PASS**: reaproveita filtros e serviços existentes, correções mínimas.
- **Segurança — PASS**: é o objetivo; relatório sem segredo.
- **Produto e escopo — PASS**: nada do fora de escopo; sem tela.
- **Custo — PASS**: ferramentas gratuitas, sem serviço AWS novo.
