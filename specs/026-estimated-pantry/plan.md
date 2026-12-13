# Implementation Plan: Estimated Pantry

**Branch**: `feat/026-estimated-pantry` | **Date**: 2026-12-13 | **Spec**: [spec.md](spec.md)

**Inputs**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

Despensa estimada por produto (em estoque, acabando, sem estoque) a partir das compras, com ajuste manual, substituindo a 015. Contrato, regra e dados no [Solutions](solutions.md).

## Technical Context

**Language/Version**: Java 21 e Spring Boot (backend); TypeScript e React (frontend).

**Primary Dependencies**: só as existentes.

**Storage**: PostgreSQL; nova tabela `pantry_adjustment`; remoção de `pantry_entry` (migration Flyway `V3__estimated_pantry.sql`).

**Testing**: JUnit (unitário e Testcontainers), Playwright com mocks e com backend real.

**Constraints**: sem estoque gravado, quantidades ou consumo; isolamento por família.

**Scale/Scope**: centenas de produtos por família, uma consulta agregada.

## Constitution Check

- **Simplicidade e reutilização — PASS**: reaproveita `purchase`, `purchase_item`, o padrão de controller da 015 e `Visual.tsx`. Uma tabela pequena.
- **Segurança — PASS**: rotas autenticadas e escopadas por `family_id`; 404 sem expor outra família.
- **Produto e escopo — PASS**: sem controle exato, validade, lote nem lista de compras (027).
- **Custo — PASS**: uma consulta por abertura da tela, sem serviço novo.
- **Governança — PASS**: modo autônomo, `feat/026-estimated-pantry` com PR único de docs e código.

## Estratégia de Execução

### Etapa 1 — Estimativa no backend (US1)

`PantryEstimator` puro, consulta agregada e `GET`, com remoção do módulo da 015 e do uso da despensa no catálogo ([Solutions, Estimativa e Remoções](solutions.md#estimativa)).

### Etapa 2 — Ajuste (US2)

Tabela, `PUT` e a regra de vigência.

### Etapa 3 — Tela (US1, US2, US3)

Nova `PantryPage` com contadores, filtros e ajuste; remoção das telas e testes da 015.

### Etapa 4 — Validação e entrega

Integração, Playwright com mocks e backend real, celular de 360 px, gates e PR para a `develop`.

## Ordem de Integração

Etapa 1 antes da 3. A remoção da 015 entra junto com a etapa 1, para o catálogo não depender de uma tabela que sai.

## Riscos

Os de [Solutions, Riscos Técnicos](solutions.md#riscos-técnicos).
