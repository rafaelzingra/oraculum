# Implementation Plan: Settings Products Tab

**Branch**: `spec/069-settings-products-tab` | **Date**: 2026-12-24 | **Spec**: [spec.md](spec.md)

**Inputs**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

O cadastro de produtos sai do menu de Compras e vira aba de Configurações, e a faixa de abas passa a rolar na horizontal. Só interface; detalhes no [Solutions](solutions.md).

## Technical Context

**Language/Version**: TypeScript e React (frontend); CSS.

**Primary Dependencies**: nenhuma nova.

**Storage**: nenhum.

**Testing**: unitário e Playwright (1440 e 360 px, com e sem admin e família, pt e en); `tsc`, lint, paridade pt/en e `no-literal-text`.

**Constraints**: sem backend nem custo; dois temas e idiomas; `docs/ui-guidelines.md`.

**Scale/Scope**: `services/settingsRoute.ts`, `shoppingRoute.ts`, `pages/SettingsPage.tsx`, novo `components/ProductsTab.tsx`, `pages/ShoppingPage.tsx`, `components/ShoppingMenu.tsx`, `App.tsx`, i18n, `App.css`, testes.

## Constitution Check

- **Simplicidade e reutilização — PASS**: reaproveita `ProductCatalog` e o padrão de abas da 067.
- **Segurança — PASS**: nenhuma API ou permissão muda.
- **Produto e escopo — PASS**: segue Spec e Grill; nada do fora de escopo.
- **Custo — PASS**: sem serviço novo.
- **Governança — PASS**: decisões do Grill para revisão do Rafael.

## Estratégia de Execução

### Etapa 1 — Produtos em Configurações (US1)
Rotas e alias, `ProductsTab`, saída de Compras, textos.

### Etapa 2 — Abas roláveis (US2)
CSS da faixa e aba atual à vista.

### Etapa 3 — Fechamento
Ajuste dos testes existentes, Playwright, prints e gates.
