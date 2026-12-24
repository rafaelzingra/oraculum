# Implementation Plan: Product Search Box

**Branch**: `spec/075-product-search-box` | **Date**: 2026-12-24 | **Spec**: [spec.md](spec.md)

**Inputs**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

Um `ProductSearchBox` com busca local substitui o menu de produto na lista de compras, no registro e edição de compra e no cupom. Detalhes no [Solutions](solutions.md).

## Technical Context

**Language/Version**: TypeScript, React e CSS (frontend). Sem backend.

**Primary Dependencies**: nenhuma nova.

**Storage**: nenhum; sem migration.

**Testing**: teste unitário da busca, Playwright (360 e 1440 px, pt e en), `tsc`, lint, paridade pt/en e `no-literal-text`.

**Constraints**: sem custo nem serviço novo; 360 px; dois temas e idiomas; alvo de toque de 44 px; 1000 produtos e cupom de 200 itens sem travar.

**Scale/Scope**: `utils/productSearch.ts`, `ProductSearchBox.tsx`, `ShoppingList.tsx`, `PurchaseFormFields.tsx`, `ReceiptImport.tsx`, `App.css`, `i18n/{pt,en}` e testes.

## Constitution Check

- **Simplicidade e reutilização — PASS**: um componente nas três telas, sem dependência nova.
- **Segurança — PASS**: sem dado novo nem rota.
- **Produto e escopo — PASS**: segue Spec e Grill; menus de mercado, categoria e unidade intactos.
- **Custo — PASS**: busca no navegador, sem serviço.
- **Governança — PASS**: decisões do Grill para revisão do Rafael.

## Estratégia de Execução

### Etapa 1 — Busca e componente (US1)
Função de busca, componente, textos e estilos.

### Etapa 2 — Telas (US2, US3)
Lista de compras, registro e edição, cupom.

### Etapa 3 — Fechamento
Testes, prints e gates.
