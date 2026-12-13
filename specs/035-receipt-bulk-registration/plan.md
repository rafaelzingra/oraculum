# Implementation Plan: Receipt Bulk Registration

**Branch**: `spec/035-receipt-bulk-registration` | **Date**: 2026-12-13 | **Spec**: [spec.md](spec.md)

**Inputs**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

Unidade e categoria sempre preenchidas nos produtos novos do cupom, e correção em lote com filtro "Other" na revisão. Tudo no frontend, conforme o [Solutions](solutions.md).

## Technical Context

**Language/Version**: TypeScript e React. O backend (Java 21, Spring Boot) não muda.

**Primary Dependencies**: só as existentes.

**Storage**: sem mudança.

**Testing**: Playwright sem navegador para a tabela de unidades; Playwright com mocks e com backend real para a tela.

**Constraints**: contrato da 017/034 e `receiptSuggestions.ts` sem mudança; sem conversão de unidade.

**Scale/Scope**: cupons de 200 itens.

## Constitution Check

- **Simplicidade e reutilização — PASS**: reaproveita `equivalentUnit`, `withProduct`, `updateAuto` e `CategorySelect`. Sem endpoint, tabela ou dependência.
- **Segurança — PASS**: sem dado novo; a gravação segue pelo `PurchaseService` com as validações da 011 e da 019.
- **Produto e escopo — PASS**: segue a Spec e o Grill; nada de conversão, IA, base externa ou mudança nos parecidos.
- **Custo — PASS**: tudo no navegador.
- **Governança — PASS**: esta branch só tem documentos; a implementação vai em `feat/035-receipt-bulk-registration`, com um commit por task.

## Estratégia de Execução

### Etapa 1 — Padrões que não bloqueiam (US1)

Tabela de unidade total e categoria "Other" com selo ([Solutions, Unidade e Categoria](solutions.md#unidade-q1-q2)), com ajuste dos testes antigos.

### Etapa 2 — Lote e filtro (US2, US3)

Seleção, barra de lote, aplicar e filtro ([Solutions, Estado de lote e filtro](solutions.md#estado-de-lote-e-filtro-q4-a-q7)).

### Etapa 3 — Validação e entrega

Cupom de 200 itens com mocks, backend real, celular de 360 px, gates e PR para a `develop`.

## Ordem de Integração

A etapa 1 antes da 2: o lote parte de produtos já preenchidos. Ambas mexem em `ReceiptImport.tsx`, em sequência.

## Riscos

Efeito declarado no fluxo manual da 017 (Grill Q1). Os de [Solutions, Riscos Técnicos](solutions.md#riscos-técnicos) e K1 a K4 do [Grill](grill.md).
