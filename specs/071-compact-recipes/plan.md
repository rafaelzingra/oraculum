# Implementation Plan: Compact Recipes

**Branch**: `spec/071-compact-recipes` | **Date**: 2026-12-24 | **Spec**: [spec.md](spec.md)

**Inputs**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

Receitas vira grade de cartões compactos (2, 3 e 4 colunas), com a receita aberta numa janela e filtros numa linha que rola. Detalhes no [Solutions](solutions.md).

## Technical Context

**Language/Version**: TypeScript, React e CSS (frontend). Sem backend.

**Primary Dependencies**: nenhuma nova.

**Storage**: nenhum; sem migration.

**Testing**: Playwright (360, 768, 1440 px, dois temas e idiomas), `tsc`, lint, paridade pt/en e `no-literal-text`.

**Constraints**: sem custo nem serviço novo; 360 px; alvo de toque de 44 px; teclado e foco da janela.

**Scale/Scope**: `RecipesPage.tsx`, `services/recipes.ts` (`RecipeEmoji`), `App.css` (`.recipe-*`), `i18n/{pt,en}/recipes.ts` e os testes listados no Solutions.

## Constitution Check

- **Simplicidade e reutilização — PASS**: reaproveita a janela do dia (057), a rolagem das abas (069) e a grade do Painel (065).
- **Segurança — PASS**: sem dado novo nem rota.
- **Produto e escopo — PASS**: segue Spec e Grill; nada do fora de escopo.
- **Custo — PASS**: sem serviço novo.
- **Governança — PASS**: decisões do Grill para revisão do Rafael.

## Estratégia de Execução

### Etapa 1 — Cartão, grade e filtros (US1)
Marcação, emoji, textos e CSS.

### Etapa 2 — Janela (US2)
Receita aberta na janela, sem "Mostrar detalhes".

### Etapa 3 — Fechamento
Testes, prints, ajuste dos specs antigos e gates.
