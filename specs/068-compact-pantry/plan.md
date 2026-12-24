# Implementation Plan: Compact Pantry

**Branch**: `spec/068-compact-pantry` | **Date**: 2026-12-23 | **Spec**: [spec.md](spec.md)

**Inputs**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

Cartão de produto baixo em linha (ícone, nome e status), duas colunas no celular, e contadores do topo da Despensa movidos para os botões de filtro. Detalhes no [Solutions](solutions.md).

## Technical Context

**Language/Version**: TypeScript, React e CSS (frontend). Sem backend.

**Primary Dependencies**: nenhuma nova.

**Storage**: nenhum; sem migration.

**Testing**: Playwright (medição em 360 × 740, ações, filtros), `tsc`, lint, paridade pt/en e `no-literal-text`.

**Constraints**: sem custo nem serviço novo; 360 px; dois temas e idiomas; alvo de toque de 44 px.

**Scale/Scope**: `ProductCard.tsx`, `PantryPage.tsx`, `ProductCatalog.tsx` (só conferência), `App.css`, `i18n/{pt,en}/pantry.ts`, `tests/product-grid.spec.ts`, `tests/pantry-cleanup.spec.ts`.

## Constitution Check

- **Simplicidade e reutilização — PASS**: um componente compartilhado, só CSS e marcação.
- **Segurança — PASS**: sem dado novo nem rota.
- **Produto e escopo — PASS**: segue Spec e Grill; nada do fora de escopo.
- **Custo — PASS**: sem serviço novo.
- **Governança — PASS**: decisões do Grill para revisão do Rafael.

## Estratégia de Execução

### Etapa 1 — Cartão e grade (US1, US2)
`ProductCard` e CSS da grade, vistos na Despensa e em Produtos.

### Etapa 2 — Topo da Despensa (US1)
Contadores nos botões de filtro; limpeza de CSS e chaves de i18n.

### Etapa 3 — Fechamento
Testes, medição, prints e gates.
