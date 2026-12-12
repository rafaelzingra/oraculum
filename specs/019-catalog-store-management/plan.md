# Implementation Plan: Catalog & Store Management

**Branch**: `spec/019-catalog-store-management` | **Date**: 2026-12-12 | **Spec**: [spec.md](spec.md)

**Inputs**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

Categoria de produto da lista fixa de 13 (com conversão das que já existem), edição de produtos e mercados e exclusão recusada para o que está em uso, conforme [Solutions](solutions.md).

## Technical Context

**Language/Version**: Java 21 e Spring Boot no backend; TypeScript e React no frontend.

**Primary Dependencies**: só as existentes.

**Storage**: PostgreSQL. A conversão e a restrição `ck_product_category` ficam em `schema.sql`, sem tabela nova ([Solutions, Conversão](solutions.md#conversão-das-categorias-que-já-existem-grill-q2-k2)).

**Testing**: unitários e de integração no backend com PostgreSQL; Playwright com mocks e com backend real.

**Target Platform**: aplicação web no celular e no desktop.

**Constraints**: rotas sob `/families/me` (ADR-002); categoria guardada como código e rotulada no frontend ([Solutions, Categoria](solutions.md#categoria-código-estável-e-rótulo-na-tela)).

**Scale/Scope**: dezenas de produtos e mercados por família.

## Constitution Check

- **Simplicidade e reutilização — PASS**: reutiliza os pacotes `product` e `store`, o padrão de `mutation.ts` e as telas existentes; sem tela, tabela, endpoint de categorias ou dependência nova.
- **Segurança — PASS**: tudo filtrado pela família, com `404` uniforme para item inexistente ou de outra família; exclusão atômica pela FK e troca de unidade serializada com `FOR UPDATE`.
- **Produto e escopo — PASS**: segue a Spec com Q1 a Q4. Sem categorias personalizadas, mescla, cadastro automático (034) ou dados fiscais.
- **Custo — PASS**: sem serviço novo.
- **Governança — PASS**: esta branch só tem documentos. A implementação acontece em `feat/019-catalog-store-management`, depois do merge da spec, com um commit por task.

## Estratégia de Execução

### Etapa 1 — Backend das categorias (US2)

Códigos no `ProductService`, conversão e restrição no `schema.sql` e ajuste dos testes existentes que usam categoria livre. Vem primeiro porque a edição valida a mesma lista e porque a restrição quebra testes antigos, que precisam ser ajustados de uma vez.

### Etapa 2 — Frontend das categorias (US2)

Constante de códigos e rótulos, `select` no catálogo e na revisão do cupom, rótulo em todas as telas que mostram a categoria e ajuste dos mocks Playwright existentes.

### Etapa 3 — Backend da edição (US1, US3)

`PUT` de produto e de mercado, a recusa de unidade com despensa e as rotas `/**` no `SecurityConfig`.

### Etapa 4 — Frontend da edição (US1, US3)

Edição no próprio item do catálogo e da lista de mercados, com resultado no padrão de `mutation.ts`.

### Etapa 5 — Backend da exclusão (US4)

`DELETE` de produto e de mercado com `usage`, com a violação de FK numa corrida convertida em `IN_USE` (Solutions, Transações). A concorrência é testada com duas transações reais.

### Etapa 6 — Frontend da exclusão e entrega (US4)

Confirmação no próprio item e mensagem de uso. Por último, o Playwright com backend real cobrindo edição e exclusão, os gates locais, os screenshots e o PR para a `develop`.

## Ordem de Integração

1. Etapa 1 antes de tudo: a restrição muda o que o banco aceita.
2. Etapa 2 depois da 1. Etapas 3 e 5, em sequência, porque alteram os mesmos serviços.
3. Etapa 4 depende da 3; etapa 6 depende da 4 e da 5, porque os botões ficam no mesmo item.

## Riscos Técnicos

- **Testes existentes com categoria livre:** ajustados nas etapas 1 e 2, sem mudar o que verificam. A suíte completa roda nessas etapas, não só os testes novos.
- **Conversão no `schema.sql`:** roda em todo start. Um teste de integração executa o script duas vezes sobre categorias antigas e confere o resultado e a idempotência.
- **Corrida entre verificação de uso e exclusão (K3):** a FK recusa o `DELETE` de forma atômica, e a violação vira `IN_USE`. A troca de unidade usa `FOR UPDATE`, porque nenhuma FK protege a verificação da despensa.

## Quality Gates

A feature altera frontend e backend, então o CI roda todos os gates do handbook:

- Frontend Build, ESLint e auditoria de dependências.
- Backend Build, Checkstyle, Spotless, Unit Tests e Integration Tests.
- Playwright.

O merge é bloqueado por processo se algum gate falhar. Self-approval é proibido: a revisão é feita por um revisor independente.

## Project Structure

```text
backend/src/main/java/com/oraculum/backend/
├── product/                   # códigos, edição e exclusão de produto (etapas 1, 3 e 5)
├── store/                     # edição e exclusão de mercado (etapas 3 e 5)
└── auth/SecurityConfig.java   # rotas /products/** e /stores/**
backend/src/main/resources/schema.sql   # conversão e ck_product_category
backend/src/test/java/.../{product,store}/

frontend/src/
├── types/product.ts           # códigos e rótulos das categorias
├── services/{product,store}.ts
├── components/ProductCatalog.tsx, ReceiptImport.tsx
├── pages/StorePage.tsx
└── telas que mostram a categoria (lista de compras, despensa, registro de compra)
frontend/tests/
└── catalog-*.spec.ts e ajustes dos mocks existentes

specs/019-catalog-store-management/
├── spec.md
├── grill.md
├── solutions.md
├── plan.md
└── tasks.md
```
