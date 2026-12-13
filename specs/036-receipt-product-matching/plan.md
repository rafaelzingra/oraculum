# Implementation Plan: Receipt Product Matching

**Branch**: `spec/036-receipt-product-matching` | **Date**: 2026-12-13 | **Spec**: [spec.md](spec.md)

**Inputs**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

Reconhecimento de itens do cupom por descrição, GTIN e semelhança no backend, guarda das associações na confirmação, selos e troca na revisão, e nomes únicos na importação. Contrato e regras no [Solutions](solutions.md).

## Technical Context

**Language/Version**: Java 21 e Spring Boot (backend), TypeScript e React (frontend).

**Primary Dependencies**: só as existentes.

**Storage**: PostgreSQL, uma tabela nova por migration V5 ([Solutions, Banco](solutions.md#banco-migration-v5)).

**Testing**: JUnit (unitário e integração), Playwright sem navegador, com mocks e com backend real.

**Constraints**: sem base externa, IA, extensão do PostgreSQL ou mudança no cadastro manual; associações por família.

**Scale/Scope**: cupons de 200 itens, catálogos de centenas de produtos (comparação em memória, uma vez por rascunho).

## Constitution Check

- **Simplicidade e reutilização — PASS**: reaproveita o mapeamento por descrição, o `suggestedProduct`, o `select` de produto e o "usar parecido" da 034; uma tabela nova.
- **Segurança — PASS**: tudo escopado por `family_id`, GTIN revalidado no servidor, parâmetros em SQL.
- **Produto e escopo — PASS**: segue Spec e Grill; sem item fora de escopo.
- **Custo — PASS**: sem serviço pago nem consulta externa.
- **Governança — PASS**: tasks na `feat/036-receipt-product-matching`, criada a partir da `spec/036-receipt-product-matching` (modo autônomo, `docs/workflow.md`).

## Estratégia de Execução

### Etapa 1 — Base de dados e GTIN (US1)

Migration V5, `Gtin`, leitura do código no parser, repositório e associação na confirmação.

### Etapa 2 — Reconhecimento (US1, US2)

`ProductMatcher` e a ordem descrição, GTIN, semelhança no rascunho, com `gtin` e `matchSource`.

### Etapa 3 — Nomes únicos (US4)

Regra no `PurchaseService` e `nameKey` no frontend.

### Etapa 4 — Revisão (US3, US4)

Contrato no frontend, selos, `receiptGtin`, ligação por nome igual.

### Etapa 5 — Validação e entrega

Fixture, testes de ponta a ponta, 360 px, gates e PR único.

## Ordem de Integração

Backend antes do frontend: o rascunho novo é compatível com o frontend atual (campos extras), e o `receiptGtin` é opcional. Etapas 1 e 2 antes da 4; a 3 pode ocorrer a qualquer momento depois da 1.

## Riscos

[Solutions, Riscos Técnicos](solutions.md#riscos-técnicos) e K1 a K4 do [Grill](grill.md).
