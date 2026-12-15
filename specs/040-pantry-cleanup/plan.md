# Implementation Plan: Pantry Cleanup

**Branch**: `spec/040-pantry-cleanup` | **Date**: 2026-12-14 | **Spec**: [spec.md](spec.md)

**Inputs**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

Esconder produtos da despensa por remoção e por regra de tempo, com desfazer; mesma visibilidade nas sugestões e receitas. Contrato e regras no [Solutions](solutions.md).

## Technical Context

**Language/Version**: Java 21 e Spring Boot (backend), TypeScript e React (frontend).

**Primary Dependencies**: só as existentes.

**Storage**: PostgreSQL, uma tabela nova e a coluna `purchase.created_at` na migration V9 (V7 é o fix da 028 e V8 a 030).

**Testing**: JUnit com Testcontainers, Playwright com mocks e com backend real.

**Constraints**: nada de exclusão; consulta da despensa com número constante de instruções SQL; 360 px sem rolagem horizontal.

**Scale/Scope**: volume de uma família.

## Constitution Check

- **Simplicidade e reutilização — PASS**: reaproveita estimador, grupos e o menu "More"; regra de visibilidade única.
- **Segurança — PASS**: tudo por família da sessão; 404 sem expor outra família.
- **Produto e escopo — PASS**: segue Spec e Grill; nada do fora de escopo.
- **Governança — PASS**: tasks na `feat/040-pantry-cleanup`, criada a partir da `spec/040-pantry-cleanup` (modo autônomo, `docs/workflow.md`).

## Estratégia de Execução

### Etapa 1 — Regra e dados (US2, US3)

Migration, `removedAt` e `purchasedAt` no `Row`, `hidden` no estimador e nos grupos, aplicado à despensa, às sugestões e às receitas.

### Etapa 2 — Remover e desfazer (US1)

Rotas `PUT` e `DELETE` e a interface.

### Etapa 3 — Validação e entrega

Testes de ponta a ponta, 360 px, gates e PR único.

## Ordem de Integração

Backend antes do frontend; as rotas novas não afetam o frontend atual.

## Riscos

[Solutions, Riscos Técnicos](solutions.md#riscos-técnicos) e K1 e K2 do [Grill](grill.md).
