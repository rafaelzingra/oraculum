# Implementation Plan: Remove Price Trends

**Branch**: `spec/063-remove-price-trends` | **Date**: 2026-12-23 | **Spec**: [spec.md](spec.md)

**Inputs**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

Tirar o painel, o cálculo, os tipos, os textos e os testes da tendência de preço da tela Análises, e acertar o layout para não sobrar coluna. Detalhes no [Solutions](solutions.md).

## Technical Context

**Language/Version**: TypeScript e React (frontend); backend e banco não mudam.

**Primary Dependencies**: nenhuma nova.

**Storage**: nenhum; sem migration.

**Testing**: unitário (`insights.spec.ts`), Playwright, `tsc`, lint, paridade pt/en e `no-literal-text`.

**Constraints**: sem custo nem serviço novo; 360 px; dois temas e idiomas; `docs/ui-guidelines.md`.

**Scale/Scope**: `InsightsPage.tsx`, `services/insights.ts`, `i18n/{pt,en}/insights.ts`, `App.css`, `tests/insights.spec.ts`.

## Constitution Check

- **Simplicidade e reutilização — PASS**: só remove código.
- **Segurança — PASS**: sem entrada nova nem endpoint.
- **Produto e escopo — PASS**: segue Spec e Grill; nada do fora de escopo.
- **Custo — PASS**: sem serviço novo.
- **Governança — PASS**: decisões do Grill para revisão do Rafael.

## Estratégia de Execução

### Etapa 1 — Remover (US1)
Cálculo, tipos, painel, textos e testes da tendência.

### Etapa 2 — Layout e fechamento
Linha inteira para "Comprado acima do usual", testes, prints e gates.
