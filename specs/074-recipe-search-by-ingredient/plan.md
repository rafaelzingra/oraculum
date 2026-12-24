# Implementation Plan: Recipe Search by Ingredient

**Branch**: `spec/074-recipe-search-by-ingredient` | **Date**: 2026-12-24 | **Spec**: [spec.md](spec.md)

**Inputs**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

A API de sugestões ganha `?q=` para buscar no catálogo inteiro por nome ou ingrediente, e a página de Receitas passa a usá-la com a busca preenchida. Contrato e regras no [Solutions](solutions.md).

## Technical Context

**Language/Version**: Java 21 e Spring Boot (backend); TypeScript e React (frontend).

**Primary Dependencies**: nenhuma nova.

**Storage**: nenhum; catálogo em memória, sem migration.

**Testing**: JUnit (`RecipeMatcherTest`, `RecipeIntegrationTest`), Playwright, `tsc`, lint, paridade pt/en e `no-literal-text`.

**Constraints**: sem custo nem serviço novo; 360 px; dois temas e idiomas; isolamento por família.

**Scale/Scope**: `RecipeMatcher`, `RecipeService`, `RecipeController`, `RecipeDtos`, `RecipesPage.tsx`, `services/recipes.ts`, `types/recipes.ts`, `i18n/{pt,en}/recipes.ts`, `App.css` (linha do cartão) e specs afins.

## Constitution Check

- **Simplicidade e reutilização — PASS**: mesma rota e mesma normalização, sem endpoint ou biblioteca novos.
- **Segurança — PASS**: `q` validado (80 caracteres), rota autenticada, isolamento por família preservado.
- **Produto e escopo — PASS**: segue Spec e Grill; sem sinônimos, filtros ou cartões novos.
- **Custo — PASS**: sem serviço novo.
- **Governança — PASS**: decisões do Grill para revisão do Rafael.

## Estratégia de Execução

### Etapa 1 — API de busca (US1)
`RecipeMatcher.search`, serviço, controller e DTO.

### Etapa 2 — Página (US1)
Serviço, tipo, página, cartão e textos.

### Etapa 3 — Fechamento
Testes, prints e gates.
