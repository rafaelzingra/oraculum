# Implementation Plan: Shopping Suggestions

**Branch**: `feat/027-shopping-suggestions` | **Date**: 2026-12-13 | **Spec**: [spec.md](spec.md)

**Inputs**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md) (contrato de API).

## Summary

Sugestões derivadas da despensa (026) numa seção "Suggested" da lista, com "Keep" e "Remove". Contrato, regra e dados no [Solutions](solutions.md).

## Technical Context

**Language/Version**: Java 21 (Spring Boot, JDBC) e TypeScript/React.

**Primary Dependencies**: só as existentes.

**Storage**: PostgreSQL; nova tabela `shopping_suggestion_dismissal` (migration Flyway `V4`).

**Testing**: JUnit (unitário e Testcontainers), Playwright com mocks e com backend real.

**Constraints**: sugestão não é item; lista da 012/025 inalterada; isolamento por família.

**Scale/Scope**: centenas de produtos por família, consulta agregada.

## Constitution Check

- **Simplicidade e reutilização — PASS**: reusa `PantryEstimator`, a adição da 012 e o padrão da lista. Uma tabela pequena.
- **Segurança — PASS**: rotas autenticadas e escopadas por `family_id`; 404 sem expor outra família.
- **Produto e escopo — PASS**: sem notificação, mercado ou preço; o usuário decide.
- **Custo — PASS**: uma consulta por abertura da lista.
- **Governança — PASS**: modo autônomo, `feat/027-shopping-suggestions` com PR único de docs e código.

## Estratégia de Execução

### Etapa 1 — Leitura (US1)

Extrair o agrupamento da despensa, `ShoppingSuggestionService` e `GET` ([Solutions, Regra](solutions.md#regra)).

### Etapa 2 — Dispensa (US3)

`PUT` e vigência.

### Etapa 3 — Tela (US1, US2, US3)

Seção "Suggested" com "Keep" e "Remove".

### Etapa 4 — Validação e entrega

Integração, Playwright com mocks e backend real, 360 px, gates e PR para a `develop`.

## Ordem de Integração

Etapa 1 antes da 3; a etapa 2 antes dos testes de dispensa na tela.

## Riscos

Os de [Solutions, Riscos Técnicos](solutions.md#riscos-técnicos).
