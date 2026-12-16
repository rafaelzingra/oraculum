# Implementation Plan: Cozy Visual Refresh

**Branch**: `spec/053-cozy-visual-refresh` | **Date**: 2026-12-16 | **Spec**: [spec.md](spec.md)

**Inputs**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

Mudança só de frontend: tokens e fonte Nunito, shell, Dashboard, lista de compras, agenda e demais telas no estilo aconchegante, nos dois temas e idiomas. Detalhes no [Solutions](solutions.md).

## Technical Context

**Language/Version**: TypeScript e React; CSS por tokens.

**Primary Dependencies**: uma nova, `@fontsource-variable/nunito` (OFL, empacotada, sem CDN).

**Storage**: nenhum; bonequinho derivado do `id`.

**Testing**: Playwright com mocks, `tsc`, lint, paridade pt/en e `no-literal-text`; backend só roda para garantir que nada mudou.

**Constraints**: 360 px sem rolagem horizontal; contraste 4,5:1 nos dois temas; sem mudança de API; sem funcionalidade nova.

**Scale/Scope**: `styles/tokens.css`, `index.css`, `App.css`, `Layouts.tsx`, `DashboardPage`, `ShoppingList`, `FamilyCalendar`, `services/dashboard.ts`, `types/product.ts`, `ProductThumb`, demais páginas, dicionários.

## Constitution Check

- **Simplicidade e reutilização — PASS**: só frontend, tokens únicos, componentes pequenos.
- **Segurança — PASS**: sem rota nem dado novo; fonte pela mesma origem.
- **Produto e escopo — PASS**: segue Spec e Grill; nada do fora de escopo.
- **Custo — PASS**: sem serviço novo; fonte com subsets e `swap`.
- **Governança — PASS**: sem insumo externo; decisões do Grill para revisão do Rafael.

## Estratégia de Execução

### Etapa 1 — Base (US1)
Tokens, fonte e componentes de apresentação.

### Etapa 2 — Shell e Dashboard (US1, US2)
Navegação, cabeçalho, saudação, bonequinhos, cartões e "Hoje na família".

### Etapa 3 — Lista, agenda e demais telas (US3, US1)
Progresso, emoji de categoria e de evento, "Vem aí" e restante das telas.

### Etapa 4 — Fechamento
Testes, contraste, 360 px, prints e gates.
