# Implementation Plan: Database Migrations

**Branch**: `spec/022-database-migrations` | **Date**: 2026-12-13 | **Spec**: [spec.md](spec.md)

**Inputs**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

Schema versionado em migrations Flyway, aplicado por comando separado antes do backend (Compose, testes, CI e, na 024, o deploy), e removido da inicialização. Conforme o [Solutions](solutions.md).

## Technical Context

**Language/Version**: Java 21, Spring Boot 3.5.9, PostgreSQL 17. Frontend não muda.

**Primary Dependencies**: Flyway (core, módulo PostgreSQL, plugin Maven), sem uso em runtime.

**Storage**: o schema atual, sem mudança de modelo; surge `flyway_schema_history`.

**Testing**: JUnit de integração com PostgreSQL (`*SchemaIntegrationTest`, `MigrationIntegrationTest`) e a suíte Playwright existente como regressão.

**Constraints**: backend sem trabalho de schema na inicialização (ADR-002); `V1` equivalente ao `schema.sql`; nada de `clean`.

**Scale/Scope**: uma migration baseline e a infraestrutura para as próximas.

## Constitution Check

- **Simplicidade e reutilização — PASS**: SQL existente reaproveitado como `V1`; ferramenta padrão em vez de runner próprio.
- **Segurança — PASS**: credenciais só por variável de ambiente; `clean` desabilitado; sem dado novo.
- **Produto e escopo — PASS**: sem mudança de modelo, réplicas ou pipeline de produção.
- **Custo — PASS**: sem serviço novo; o passo roda no Compose e no GitHub Actions.
- **Governança — PASS**: modo autônomo, feature em `feat/022-database-migrations` com PR único de docs e código; ADR-002 e Product Vision não mudam.

## Estratégia de Execução

### Etapa 1 — Migrations e comando (US1, US2)

`V1`, dependências e plugin, propriedades do backend, remoção do `schema.sql` ([Solutions, Dependências, Comando, Estrutura](solutions.md#dependências-e-configuração)).

### Etapa 2 — Ambientes

Compose, `test.mjs` e CI aplicam as migrations antes ([Solutions, Uso nos ambientes](solutions.md#uso-nos-ambientes)).

### Etapa 3 — Testes e documentação (US3)

Auxiliar de testes, `*SchemaIntegrationTest` adaptados, `MigrationIntegrationTest` e `docs/local-development.md` ([Solutions, Testes](solutions.md#testes-q5)).

## Ordem de Integração

A etapa 1 antes da 2: sem o comando não há o que chamar. A remoção do `schema.sql` só no mesmo PR em que Compose, `test.mjs` e CI já migram, para nunca deixar a suíte sem schema.
