# Implementation Plan: Store Foundation

**Branch**: `spec/013-store-foundation` | **Date**: 2026-12-08 | **Spec**: [spec.md](spec.md)

**Input**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

Planejar o cadastro e a consulta de estabelecimentos da família atual. A implementação futura reutilizará autenticação, vínculo familiar, persistência, layout e tratamento de resultados existentes, conforme [Solutions](solutions.md), sem antecipar compras ou histórico.

## Technical Context

**Language/Version**: Java 21 no backend; TypeScript e React no frontend.

**Primary Dependencies**: Spring Boot, Spring Security, Spring JDBC, React e Vite já adotados.

**Storage**: PostgreSQL existente com UTF-8; evolução idempotente do esquema conforme [Solutions](solutions.md).

**Testing**: Testes unitários, integração com PostgreSQL isolado e Playwright.

**Target Platform**: Aplicação web com frontend e backend existentes.

**Project Type**: Frontend web e backend REST no mesmo repositório.

**Performance Goals**: Nenhuma meta numérica adicional definida.

**Constraints**: JWT em cookie HttpOnly; família como boundary; limites, escopo e tratamento de resultados conforme [Spec](spec.md).

**Scale/Scope**: Uma fundação de cadastro e consulta sem edição, exclusão, compras ou histórico.

## Constitution Check

- **Simplicidade e reutilização — PASS**: reutilizar autenticação, família, padrões de catálogo e componentes; não adicionar infraestrutura ou bibliotecas.
- **Produto e escopo — PASS**: atender à Feature 013 sem antecipar Features 014 ou 016.
- **Segurança e arquitetura — PASS**: manter família como boundary, stack oficial e contrato definido em [Solutions](solutions.md).
- **Qualidade — PASS**: prever testes automatizados, Playwright e gates aplicáveis; não exigir ordem de criação dos testes.
- **Governança — PASS**: manter apenas documentos na branch `spec/*`; implementar somente após revisão, PR e merge da especificação em `develop`, em branch `feat/*`.

## Estratégia de Execução

1. Após aprovação e merge dos artefatos, criar branch `feat/*` e preparar banco de teste isolado com UTF-8, sem alterar volumes existentes.
2. Evoluir o esquema e validar banco novo e existente; implementar operações e proteção da rota segundo [Solutions](solutions.md), preservando autenticação e família.
3. Após disponibilizar o contrato de backend, integrar a página Markets à navegação; manter Família e Shopping como telas separadas.
4. Cobrir os comportamentos da Spec com testes adequados; executar Playwright após integrar frontend e backend.
5. Validar regressões e quality gates; registrar resultados sem presumir aprovação de verificações não executadas.

## Riscos Técnicos

- **R1 — Isolamento**: validar resolução de família e rejeição de entrada alheia no backend e nos testes de integração.
- **R2 e R3 — Resultado incerto e identidade**: validar recuperação sem repetição, identificação estável e respostas tardias na integração e no Playwright.
- **R4 — Unicode**: testar as mesmas entradas-limite nas duas camadas e a persistência em banco UTF-8.
- **R5 — Consulta indisponível**: testar que falha permanece distinguível de cadastro vazio.

Os riscos e as decisões correspondentes estão em [Grill](grill.md) e [Solutions](solutions.md).

## Project Structure

```text
backend/
├── src/main/java/com/oraculum/backend/
│   ├── auth/SecurityConfig.java
│   ├── family/
│   └── store/
├── src/main/resources/schema.sql
└── src/test/java/com/oraculum/backend/store/
frontend/
├── src/layout/
├── src/pages/
├── src/services/
├── src/types/
└── tests/
specs/013-store-foundation/
├── spec.md
├── grill.md
├── solutions.md
└── plan.md
```

**Structure Decision**: Adicionar somente os arquivos de domínio, interface e testes necessários ao cadastro, reutilizando as estruturas existentes.

## Validation and Quality Gates

Após implementação, usar ambiente de teste isolado com portas, banco e volumes próprios; não apagar dados existentes.

1. Autenticar contas de duas famílias; cadastrar estabelecimentos, incluindo nomes iguais, e verificar identificações estáveis e isolamento.
2. Verificar cancelamento, limites e espaços Unicode, ausência de autenticação ou família, rejeição de família informada e consulta vazia ou indisponível.
3. Simular resposta perdida e falha de recuperação; verificar incerteza, ausência de repetição automática e aviso antes de novo envio. Confirmar também expiração da autenticação.
4. Validar navegação entre Família, Shopping e Markets em desktop e mobile, incluindo o topo da página.
5. Executar os gates aplicáveis e registrar seus resultados:

- Frontend Build: `npm run build`.
- Backend Build: `.\mvnw.cmd -B -DskipTests package`.
- Unit Tests: `.\mvnw.cmd -B -Punit-tests clean test`.
- Integration Tests: `.\mvnw.cmd -B -Pintegration-tests clean test`, com PostgreSQL isolado.
- Playwright: `npm run test:e2e`, com serviços de teste disponíveis.
- ESLint: `npm run lint:eslint`; executar também `npm run lint`.
- Checkstyle: `.\mvnw.cmd -B checkstyle:check`.
- Spotless: `.\mvnw.cmd -B spotless:check`.
- Dependabot: verificar alertas e regras aplicáveis; indisponibilidade não equivale a zero alertas.

Executar comandos npm em `frontend` e Maven em `backend`. Nenhum gate foi executado por este plano.

## Constitution Re-check

- **PASS**: o modelo mantém o boundary da família e não antecipa operações de compra.
- **PASS**: validação e testes são previstos sem declarar sua execução antecipadamente.
- **PASS**: decisões e contratos permanecem em [Spec](spec.md) e [Solutions](solutions.md), sem criar artefatos adicionais ao workflow oficial.
