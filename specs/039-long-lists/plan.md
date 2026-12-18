# Implementation Plan: Long Lists

**Branch**: `spec/039-long-lists` | **Date**: 2026-12-14 | **Spec**: [spec.md](spec.md)

**Inputs**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

Paginação de 20 itens e busca por nome nas listas longas, grupo "Completed (N)" recolhido na lista de compras e nenhuma tela com ID técnico, só no frontend. Contrato (nenhum) e decisões técnicas no [Solutions](solutions.md).

## Technical Context

**Language/Version**: TypeScript e React (frontend); backend sem mudança.

**Primary Dependencies**: só as existentes.

**Storage**: nenhum.

**Testing**: Playwright sem navegador com mocks e com backend real; testes Playwright sem `page` para as funções puras.

**Constraints**: 360 px sem rolagem horizontal, alvo de toque de 44 px, ações e ordem das listas inalteradas.

**Scale/Scope**: onze listas paginadas, três buscas, um grupo recolhido e a remoção de IDs em todas as telas.

## Constitution Check

- **Simplicidade e reutilização — PASS**: um hook, um controle e um componente de lista para todas as telas; sem biblioteca nova.
- **Produto e escopo — PASS**: sem mudar API, ações ou ordenação; nada de rolagem infinita, fotos ou grade.
- **Segurança — PASS**: sem dado novo; IDs deixam de ser exibidos.
- **Governança — PASS**: tasks na `feat/039-long-lists`, criada a partir da `spec/039-long-lists` (modo autônomo, `docs/workflow.md`).

## Estratégia de Execução

### Etapa 1 — Base (US2)

Helpers, `Pagination`, `PagedList`, rótulos e CSS.

### Etapa 2 — Cupom (US1)

Revisão paginada, busca e lote global.

### Etapa 3 — Demais listas e lista de compras (US2, US3, US4)

Catálogo, despensa, compras, mercados, membros, receitas, lembretes e grupo recolhido.

### Etapa 4 — IDs e fechamento (US5)

Remoção dos IDs, varredura automatizada, guia de interface, testes existentes, 360 px e gates.
