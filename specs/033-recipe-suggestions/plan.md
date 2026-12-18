# Implementation Plan: Recipe Suggestions

**Branch**: `feat/033-recipe-suggestions` | **Date**: 2026-12-13 | **Spec**: [spec.md](spec.md)

**Inputs**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

Sugestões de receitas só leitura, de um catálogo versionado cruzado com a despensa estimada da 026, conforme o [Solutions](solutions.md).

## Technical Context

**Language/Version**: Java 21, Spring Boot; TypeScript e React.

**Primary Dependencies**: só as existentes (JSON lido com o Jackson já presente).

**Storage**: sem mudança; nada é persistido, sem migration.

**Testing**: JUnit e Testcontainers; Playwright com mocks e com backend real.

**Constraints**: custo zero, sem chamada externa, sem escrita.

**Scale/Scope**: cerca de 30 receitas por família consultada.

## Constitution Check

- **Simplicidade e reutilização — PASS**: reaproveita `PantryService` e o layout; sem dependência nem tabela.
- **Segurança — PASS**: boundary familiar existente; só leitura.
- **Produto e escopo — PASS**: Spec e Grill; favoritos, fotos, cadastro e planejamento fora.
- **Custo — PASS**: catálogo no repositório.
- **Governança — PASS com nota**: spec e código no mesmo PR da `feat/033-recipe-suggestions` (modo autônomo, `docs/workflow.md`); o ADR da fonte das receitas pedido pelo Product Vision não existe e a decisão está no Grill Q1, para o Rafael revisar.

## Estratégia de Execução

### Etapa 1 — Catálogo e casamento (US1)
Catálogo, `RecipeMatcher` e testes unitários primeiro.

### Etapa 2 — Endpoint (US1)
`RecipeService`, `RecipeController` ([Solutions, Contrato](solutions.md#contrato-de-api)) e integração.

### Etapa 3 — Tela (US1, US2)
`RecipesPage`, navegação, filtros, busca e detalhe.

### Etapa 4 — Validação e entrega
Mocks a 360 px, backend real, gates e PR para a `develop`.

## Ordem de Integração

Catálogo e matcher, endpoint, tela com navegação.

## Riscos

[Solutions, Riscos Técnicos](solutions.md#riscos-técnicos) e K1 a K3 do [Grill](grill.md).
