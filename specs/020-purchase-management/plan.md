# Implementation Plan: Purchase Management

**Branch**: `spec/020-purchase-management` | **Date**: 2026-12-13 | **Spec**: [spec.md](spec.md)

**Inputs**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

Total e quantidade de itens derivados na resposta de compras, ordem por data desc, edição em bloco e exclusão de compras, com a tela "Compras Realizadas" ajustada ao mock. Detalhes no [Solutions](solutions.md).

## Technical Context

**Language/Version**: Java 21 e Spring Boot no backend; TypeScript e React no frontend.

**Primary Dependencies**: só as existentes.

**Storage**: PostgreSQL, sem mudança no `schema.sql` (total derivado; `purchase_item` já guarda a unidade).

**Testing**: integração no backend com PostgreSQL; Playwright com mocks e com backend real.

**Target Platform**: aplicação web no celular e no desktop.

**Constraints**: rotas sob `/families/me` (ADR-002); contrato só no [Solutions](solutions.md#contrato-da-api).

**Scale/Scope**: dezenas de compras por família, dezenas de itens por compra.

## Constitution Check

- **Simplicidade e reutilização — PASS**: reaproveita `PurchaseService`, os validadores da 014, `catalogMutation` e `PurchaseList`; sem tabela, coluna ou dependência.
- **Segurança — PASS**: tudo filtrado pela família da sessão, `404` uniforme, edição e exclusão atômicas com a compra bloqueada.
- **Produto e escopo — PASS**: segue a Spec com Q1 a Q8; sem descontos, pagamentos, impostos, paginação ou criação de cadastro na edição.
- **Custo — PASS**: sem serviço novo.
- **Governança — PASS**: esta branch só tem documentos. A implementação acontece em `feat/020-purchase-management`, depois do merge da spec, com um commit por task.

## Estratégia de Execução

### Etapa 1 — Backend (US1, US2, US3)

Total e contagem na resposta, ordem da lista, `update` e `delete` com rotas e segurança, e ajuste dos testes existentes. Vem primeiro porque o frontend consome o contrato.

### Etapa 2 — Lista com resumo (US1)

`isPurchase`, `sortPurchases` e resumo (data, mercado, itens, total) no `PurchaseList`.

### Etapa 3 — Edição (US2)

Extração do `PurchaseFormFields`, `updatePurchase` e o formulário de edição no item, com a regra de unidade trocada.

### Etapa 4 — Exclusão (US3)

`deletePurchase` e a confirmação no item.

### Etapa 5 — Validação com backend real e entrega

Playwright com backend real, gates locais, screenshots de celular e PR para a `develop`.

## Ordem de Integração

1. A etapa 1 vem antes de tudo.
2. As etapas 2, 3 e 4 mexem em `PurchaseList` e `PurchaseRegistration` e seguem em sequência.
