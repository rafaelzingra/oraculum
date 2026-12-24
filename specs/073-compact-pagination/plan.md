# Implementation Plan: Compact Pagination

**Branch**: `spec/073-compact-pagination` | **Date**: 2026-12-24 | **Spec**: [spec.md](spec.md)

**Inputs**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

O `Pagination` ganha apresentação compacta até 720 px (setas, "1 de 3 · 45 itens", uma linha), por CSS e marcação no componente compartilhado. Detalhes no [Solutions](solutions.md).

## Technical Context

**Language/Version**: TypeScript, React e CSS (frontend). Sem backend.

**Primary Dependencies**: nenhuma nova.

**Storage**: nenhum; sem migration.

**Testing**: Playwright (medidas em 360, 390 e 1440 px, setas, anúncio, foco, sobreposição), `tsc`, lint, paridade pt/en e `no-literal-text`.

**Constraints**: sem custo nem serviço novo; 360 px; dois temas e idiomas; alvo de toque de 44 px.

**Scale/Scope**: `Pagination.tsx`, `App.css`, `i18n/{pt,en}/family.ts` e `long-lists.spec.ts` com specs afins.

## Constitution Check

- **Simplicidade e reutilização — PASS**: um componente, sem estilo por tela.
- **Segurança — PASS**: sem dado novo nem rota.
- **Produto e escopo — PASS**: segue Spec e Grill; computador intacto.
- **Custo — PASS**: sem serviço novo.
- **Governança — PASS**: decisões do Grill para revisão do Rafael.

## Estratégia de Execução

### Etapa 1 — Controle compacto (US1)
Marcação, texto novo e CSS.

### Etapa 2 — Fechamento
Testes, prints e gates.
