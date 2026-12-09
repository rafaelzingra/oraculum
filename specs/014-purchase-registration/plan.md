# Implementation Plan: Purchase Registration

**Branch**: `spec/014-purchase-registration` | **Date**: 2026-12-08 | **Spec**: [spec.md](spec.md)

**Input**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

Planejar registro e consulta de compras da família, reutilizando autenticação, catálogo, estabelecimentos, layout e padrões existentes, sem antecipar histórico, despensa ou análises.

## Technical Context

**Language/Version**: Java 21 no backend; TypeScript e React no frontend.

**Primary Dependencies**: Spring Boot, Spring Security, Spring JDBC, React e Vite já adotados.

**Storage**: PostgreSQL existente, com evolução idempotente do esquema conforme [Solutions](solutions.md).

**Testing**: Testes unitários, integração com PostgreSQL isolado e Playwright, seguindo Red → Green → Refactor.

**Target Platform**: Aplicação web com frontend e backend existentes.

**Project Type**: Frontend web e backend REST no mesmo repositório.

**Performance Goals**: Nenhuma meta numérica adicional definida.

**Constraints**: JWT em cookie HttpOnly; família como boundary; valores exatos, atomicidade e escopo definidos na [Spec](spec.md) e [Solutions](solutions.md).

**Scale/Scope**: Cadastro manual e consulta de compras da família, sem edição, exclusão ou recursos posteriores.

## Constitution Check

- **Simplicidade e reutilização — PASS**: usar stack, autenticação, vínculos e componentes existentes, sem novas dependências ou infraestrutura.
- **Produto e escopo — PASS**: atender à Feature 014 sem antecipar Features 015 a 019.
- **Segurança e integridade — PASS**: resolver família pela sessão, validar referências e garantir atomicidade conforme [Solutions](solutions.md).
- **Qualidade — PASS**: planejar TDD, testes automatizados, Playwright e gates aplicáveis.
- **Governança — PASS**: manter apenas artefatos SDD na branch `spec/*`; implementar somente após revisão, PR e merge da spec em `develop`, em branch `feat/*`.

## Estratégia de Execução

1. Após aprovação e merge dos artefatos, criar `feat/014-purchase-registration` a partir de `develop` e preparar serviços e banco de teste isolados, sem alterar volumes existentes.
2. Escrever testes de esquema, serviço e integração para cadastro, consulta, segurança e atomicidade; observar falhas antes de evoluir o esquema e o backend segundo [Solutions](solutions.md).
3. Escrever cenários de interface e validação decimal antes de integrar a compra à página Shopping; reutilizar serviços de produtos, estabelecimentos e mutação.
4. Integrar os fluxos e validar os cenários da Spec, inclusive falha de resposta e recuperação, sem repetir o registro.
5. Refatorar mantendo testes verdes; executar regressões e quality gates e registrar resultados reais, sem presumir sucesso.

## Riscos Técnicos

- **R1 — Família**: testar isolamento também nas chaves de persistência e respostas indistinguíveis.
- **R2 — Atomicidade**: induzir falha entre gravação da compra e dos itens, verificando rollback e ausência de confirmação prematura.
- **R3 — Resultado incerto**: simular resposta perdida, consulta tardia e duplo envio; não inferir resultado nem repetir automaticamente.
- **R4 — Valores**: testar entradas-limite e equivalência decimal nas camadas e no banco, sem ponto flutuante.
- **R5 e R6 — Identidade e consulta**: testar homônimos, seleções corretas, vazio e falhas distintas.

Os riscos e decisões correspondentes estão em [Grill](grill.md) e [Solutions](solutions.md).

## Project Structure

```text
backend/
├── src/main/java/com/oraculum/backend/
│   ├── auth/SecurityConfig.java
│   └── purchase/
├── src/main/resources/schema.sql
└── src/test/java/com/oraculum/backend/purchase/
frontend/
├── src/components/
├── src/pages/ShoppingPage.tsx
├── src/services/
├── src/types/
└── tests/
specs/014-purchase-registration/
├── spec.md
├── grill.md
├── solutions.md
├── plan.md
└── tasks.md
```

**Structure Decision**: Adicionar apenas os arquivos de domínio, interface e testes necessários, preservando as telas existentes.

## Validation and Quality Gates

Usar banco e serviços isolados com portas e volumes próprios; não apagar dados existentes.

1. Registrar compra com produtos e estabelecimentos homônimos, itens repetidos, valores-limite e data válida; consultar e comparar os dados exatos.
2. Verificar datas e valores inválidos, cancelamento, referências inexistentes e de outra família, ausência de autenticação ou família, rollback e isolamento de leitura.
3. Simular resposta perdida, falha de recuperação, autenticação expirada e duplo envio; verificar estados e avisos definidos na Spec.
4. Confirmar que a lista de compras não é modificada e nenhuma movimentação de despensa é criada. Exercitar Shopping em desktop e mobile.
5. Executar os gates aplicáveis e registrar o resultado de cada um:

- Frontend Build: `npm run build`.
- Backend Build: `.\mvnw.cmd -B -DskipTests package`.
- Unit Tests: `.\mvnw.cmd -B -Punit-tests clean test`.
- Integration Tests: `.\mvnw.cmd -B -Pintegration-tests clean test`, com PostgreSQL isolado.
- Playwright: `npm run test:e2e`, com serviços de teste disponíveis.
- ESLint: `npm run lint:eslint`; executar também `npm run lint`.
- Checkstyle: `.\mvnw.cmd -B checkstyle:check`.
- Spotless: `.\mvnw.cmd -B spotless:check`.
- Dependabot: verificar que permanece habilitado e registrar disponibilidade e alertas aplicáveis.

Executar npm em `frontend` e Maven em `backend`. Nenhum gate foi executado por este plano.

## Constitution Re-check

- **PASS**: o modelo mantém o boundary da família, a stack oficial e o escopo da Feature 014.
- **PASS**: testes e validação estão previstos sem declarar execução antecipada.
- **PASS**: decisões técnicas permanecem em [Solutions](solutions.md); não são criados artefatos extras ao workflow oficial.
