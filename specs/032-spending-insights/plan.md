# Implementation Plan: Spending Insights

**Branch**: `feat/032-spending-insights` | **Date**: 2026-12-13 | **Spec**: [spec.md](spec.md)

**Inputs**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

Tela "Insights" só leitura, calculada no navegador a partir das compras existentes, conforme o [Solutions](solutions.md).

## Technical Context

**Language/Version**: TypeScript e React. O backend (Java 21, Spring Boot) não muda.

**Primary Dependencies**: só as existentes.

**Storage**: sem mudança; nada é persistido.

**Testing**: Playwright sem navegador para as funções puras; Playwright com mocks e com backend real para a tela.

**Constraints**: sem endpoint, tabela, metas, previsão nem exportação.

**Scale/Scope**: histórico de compras de uma família.

## Constitution Check

- **Simplicidade e reutilização — PASS**: reaproveita `listPurchases`, `categoryLabel` e o layout. Sem dependência.
- **Segurança — PASS**: só leitura, pelo boundary familiar existente.
- **Produto e escopo — PASS**: segue a Spec e o Grill; metas, previsão e exportação fora.
- **Custo — PASS**: tudo no navegador.
- **Governança — PASS**: spec e código no mesmo PR da `feat/032-spending-insights` (modo autônomo, `docs/workflow.md`).

## Estratégia de Execução

### Etapa 1 — Cálculo (US1, US2, US3)

`services/insights.ts` com testes unitários primeiro ([Solutions, Agregação](solutions.md#agregação-frontendsrcservicesinsightsts-funções-puras)).

### Etapa 2 — Tela e navegação

`InsightsPage`, item de menu e estilos ([Solutions, Interface](solutions.md#interface-frontendsrcpagesinsightspagetsx-estilos-em-appcss)).

### Etapa 3 — Validação e entrega

Mocks a 360 px, backend real, gates e PR para a `develop`.

## Ordem de Integração

Cálculo antes da tela; a navegação junto da tela.

## Riscos

[Solutions, Riscos Técnicos](solutions.md#riscos-técnicos) e K1 a K3 do [Grill](grill.md).
