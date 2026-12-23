# Implementation Plan: Recurring Product Suggestions

**Branch**: `spec/064-recurring-product-suggestions` | **Date**: 2026-12-23 | **Spec**: [spec.md](spec.md)

**Inputs**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

Sugerir em toda lista o produto de "compra sempre", com dispensa que vale até a lista ser finalizada, "ainda tenho" como dispensa, sem aviso no sino e com "Manter todas". Contrato, dados e regra no [Solutions](solutions.md).

## Technical Context

**Language/Version**: Java e Spring Boot (backend); TypeScript e React (frontend).

**Primary Dependencies**: nenhuma nova.

**Storage**: migration `V22` (coluna `dismissed_at` e tabela `shopping_list_cycle`).

**Testing**: JUnit, Testcontainers, Playwright (mocks e backend real); `tsc`, lint, paridade pt/en e `no-literal-text`.

**Constraints**: sem custo nem serviço novo; consulta única por família; 360 px; dois temas e idiomas; `docs/ui-guidelines.md`.

**Scale/Scope**: `ShoppingSuggestionService/Repository`, `ShoppingListRepository.finishCycle`, migration, `ShoppingList.tsx`, `types/shoppingList.ts`, `services/notifications.ts`, dicionários.

## Constitution Check

- **Simplicidade e reutilização — PASS**: reaproveita estimador, agrupamento e consulta da 027; sem endpoint novo.
- **Segurança e isolamento — PASS**: tudo por `family_id`; tabela nova com chave de família.
- **Produto e escopo — PASS**: segue Spec e Grill; nada do fora de escopo.
- **Custo — PASS**: sem serviço novo.
- **Governança — PASS**: decisões do Grill para revisão do Rafael.

## Estratégia de Execução

### Etapa 1 — Backend (US1, US2)
Migration, marcador de finalização, regra e testes.

### Etapa 2 — Frontend (US1, US2, US3)
Razão `recurring`, sino, texto e "Manter todas".

### Etapa 3 — Fechamento
Testes, prints e gates.
