# Implementation Plan: Shopping Menu

**Branch**: `spec/038-shopping-menu` | **Date**: 2026-12-14 | **Spec**: [spec.md](spec.md)

**Inputs**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

Menu em grade de Shopping e cinco telas com endereço por hash, só no frontend. Contrato (nenhum), endereços e decisões técnicas no [Solutions](solutions.md).

## Technical Context

**Language/Version**: TypeScript e React (frontend); backend sem mudança.

**Primary Dependencies**: só as existentes.

**Storage**: nenhum.

**Testing**: Playwright sem navegador com mocks e com backend real.

**Constraints**: 360 px sem rolagem horizontal, alvo de toque de 44 px, conteúdo das seções inalterado.

**Scale/Scope**: uma página de Shopping dividida em menu e cinco telas.

## Constitution Check

- **Simplicidade e reutilização — PASS**: reusa a navegação por hash e os componentes; sem biblioteca de rotas.
- **Produto e escopo — PASS**: só Shopping, sem mudar regras das seções.
- **Segurança — PASS**: sem dado novo nem rota de API.
- **Governança — PASS**: tasks na `feat/038-shopping-menu`, criada a partir da `spec/038-shopping-menu` (modo autônomo, `docs/workflow.md`).

## Estratégia de Execução

### Etapa 1 — Endereços e navegação (US2)

`shoppingRoute`, uso no `App` e no `Layouts`, item lateral ativo.

### Etapa 2 — Menu, telas e catálogo (US1)

`ShoppingMenu`, cabeçalho de seção, carga do catálogo no `ShoppingPage`, divisão do `PurchaseRegistration`, "Add product".

### Etapa 3 — Botão flutuante e fechamento (US3)

Botão por seção, CSS, ajuste dos testes existentes, novo spec, 360 px e gates.
