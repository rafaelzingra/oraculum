# Implementation Plan: Pantry Foundation

**Branch**: `spec/015-pantry-foundation` | **Date**: 2026-12-09 | **Spec**: [spec.md](spec.md)

**Inputs**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

Implementar entradas manuais de produtos da família e consultar seu histórico e o total exato das quantidades recebidas, sem representar o total como estoque físico atual. Reutilizar autenticação, catálogo, layout e padrões existentes, seguindo os limites da Spec e as decisões de [Solutions](solutions.md).

## Technical Context

**Language/Version**: Java 21, TypeScript e React.

**Primary Dependencies**: Spring Boot, Spring Security, Spring JDBC, Vite e dependências existentes.

**Storage**: PostgreSQL existente, evoluído idempotentemente para persistir entradas familiares.

**Testing**: Testes unitários e de integração do backend; Playwright para fluxos da interface.

**Target Platform**: Aplicação web existente.

**Project Type**: Frontend web e backend REST no mesmo repositório.

**Performance Goals**: Nenhuma meta numérica específica definida.

**Constraints**: JWT em cookie HttpOnly; família como boundary; produtos e entradas limitados à família autenticada; quantidades exatas; sem saídas, consumo, ajustes ou criação automática por compras.

**Scale/Scope**: Registro e consulta de entradas, total agrupado por produto e histórico. Sem edição, exclusão ou funcionalidades posteriores de despensa.

## Constitution Check

- **Simplicidade — PASS**: Reutilizar a arquitetura, autenticação, catálogo e padrões existentes, sem dependências ou infraestrutura novas.
- **Alinhamento de produto — PASS**: Entregar registro de entradas e consulta do total recebido e histórico previstos na Feature 015; rotular o total como quantidades recebidas registradas, não estoque atual.
- **Segurança — PASS**: Derivar a família da sessão e validar o vínculo familiar de cada produto.
- **Escopo — PASS**: Não adicionar consumo, saídas, ajustes, integração de compras, vencimentos, lotes ou alertas.
- **Qualidade — PASS**: Planejar testes de persistência, isolamento, precisão, estados da interface e fluxos Playwright, além dos quality gates aplicáveis.

## Estratégia de Execução

1. Implementar a persistência idempotente das entradas, com vínculos por família e produto e cálculo do total derivado do histórico.
2. Implementar criação e consulta restritas à família autenticada, incluindo validação decimal e rejeições indistinguíveis para produto ausente ou alheio.
3. Integrar a página Pantry à navegação, permitindo registrar entradas e consultar totais e histórico sem chamar operações de compras ou lista.
4. Validar limites, agregação decimal, identidade de produtos, estados vazios e falhas, cancelamento e isolamento familiar.
5. Executar os gates aplicáveis e confirmar que a interface identifica o total como quantidades recebidas registradas, nunca como estoque físico atual.

## Riscos Técnicos

- **R1 — Boundary familiar**: Uma referência de produto fora da família não pode ser persistida nem revelar dados alheios.
- **R2 — Soma exata**: Entradas individuais válidas podem somar mais que o limite de uma entrada; não arredondar nem impor novo limite de produto.
- **R3 — Interpretação do total**: O rótulo da interface deve distinguir o total registrado de estoque físico disponível.
- **R4 — Histórico**: Entradas repetidas, inclusive na mesma data, devem permanecer identificáveis e ter ordenação estável.
- **R5 — Falha de consulta**: Erros de catálogo, despensa ou histórico devem permanecer distintos de listas vazias.

## Project Structure

```text
backend/
├── src/main/java/com/oraculum/backend/
│   ├── auth/SecurityConfig.java
│   └── pantry/
├── src/main/resources/schema.sql
└── src/test/java/com/oraculum/backend/pantry/
frontend/
├── src/components/
├── src/pages/PantryPage.tsx
├── src/services/pantry.ts
├── src/types/pantry.ts
├── src/App.tsx
└── tests/
specs/015-pantry-foundation/
├── spec.md
├── grill.md
├── solutions.md
├── plan.md
└── tasks.md
```

**Structure Decision**: Adicionar somente o domínio de pantry e sua página, integrando a navegação existente e preservando os módulos de compras e lista sem alterações comportamentais.

## Validation and Quality Gates

Executar validações com PostgreSQL isolado e serviços de teste próprios, sem remover ou alterar volumes existentes.

- **Frontend Build**: `npm run build` em `frontend`.
- **Backend Build**: `.\mvnw.cmd -B -DskipTests package` em `backend`.
- **Unit Tests**: `.\mvnw.cmd -B -Punit-tests clean test` em `backend`.
- **Integration Tests**: `.\mvnw.cmd -B -Pintegration-tests clean test` com PostgreSQL isolado.
- **Playwright**: `npm run test:e2e` com frontend e backend de teste disponíveis.
- **ESLint e Oxlint**: `npm run lint:eslint` e `npm run lint` em `frontend`.
- **Checkstyle**: `.\mvnw.cmd -B checkstyle:check` em `backend`.
- **Spotless**: `.\mvnw.cmd -B spotless:check` em `backend`.
- **Dependabot**: Confirmar que permanece habilitado e registrar alertas aplicáveis.

Nenhum gate é declarado como executado por este plano.

## Constitution Re-check

- **PASS**: A solução mantém a arquitetura existente e a família como boundary de segurança.
- **PASS**: O total é derivado das entradas com precisão decimal e explicitamente não representa estoque físico atual.
- **PASS**: O escopo não inclui saídas, consumo, ajuste, integração automática com compras ou demais funcionalidades futuras.
