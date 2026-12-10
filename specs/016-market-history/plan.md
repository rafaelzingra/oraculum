# Implementation Plan: Market History

**Branch**: `spec/016-market-history` | **Date**: 2026-12-09 | **Spec**: [spec.md](spec.md)

**Inputs**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

Planejar a consulta somente leitura do histórico de compras por estabelecimento e a identificação do estabelecimento mais recente na área Markets existente. A implementação futura reutilizará as consultas e os tipos das Features 013 e 014, conforme [Solutions](solutions.md), sem criar endpoint, persistência ou análise agregada.

## Technical Context

**Language/Version**: TypeScript e React no frontend; Java 21 no backend existente, sem alteração prevista.

**Primary Dependencies**: Vite, React e serviços de consulta existentes.

**Storage**: PostgreSQL existente, sem alteração de esquema ou gravações nesta feature.

**Testing**: Testes Playwright existentes, seguindo Red → Green → Refactor conforme [Solutions](solutions.md).

**Target Platform**: Aplicação web existente.

**Project Type**: Frontend web integrado às APIs REST existentes.

**Performance Goals**: Nenhuma meta numérica adicional definida.

**Constraints**: Reutilizar `GET /families/me/stores` e `GET /families/me/purchases`; manter família autenticada como boundary; preservar identidades e registros repetidos; somente leitura.

**Scale/Scope**: Histórico cronológico por estabelecimento e resumo dos estabelecimentos associados à maior data de compra, sem backend novo, métricas, gráficos, totais ou análise de preços.

## Constitution Check

- **Simplicidade e reutilização — PASS**: reutilizar serviços, tipos, navegação e área Markets existentes, sem dependências ou estruturas novas.
- **Segurança — PASS**: consumir consultas familiares existentes, sem aceitar identificador de família do cliente ou ampliar o escopo dos dados.
- **Produto e escopo — PASS**: atender às duas histórias da Feature 016 sem introduzir escrita, análise de preços, frequência ou gastos.
- **Qualidade — PASS**: prever testes automatizados para os cenários da Spec, incluindo Playwright e Red → Green → Refactor.
- **Governança — PASS**: esta branch `spec/*` recebe somente artefatos documentais; a implementação depende de aprovação, merge e branch `feat/*`.

## Estratégia de Execução

1. Após aprovação e merge dos artefatos, criar a branch `feat/016-market-history`.
2. Escrever testes para consulta agrupada por identidade do estabelecimento, registros repetidos, ordenação e estados de consulta antes de integrar a interface.
3. Ampliar a página Markets existente para apresentar estabelecimentos com e sem compras, reutilizando `listStores`, `listPurchases` e os tipos atuais.
4. Apresentar o resumo do estabelecimento ou estabelecimentos associados à maior data registrada, preservando empates e datas futuras conforme [Spec](spec.md).
5. Validar que falhas não são apresentadas como resultados vazios e que a experiência não envia mutações; executar os quality gates aplicáveis e registrar seus resultados reais.

## Riscos Técnicos

- **Boundary familiar**: a tela deve depender apenas das consultas existentes da família autenticada e nunca aceitar família de destino.
- **Dados incompletos**: falha em qualquer consulta necessária não pode ser convertida em histórico vazio.
- **Datas e empates**: comparar datas de calendário sem inferir horário nem escolher arbitrariamente um estabelecimento empatado.
- **Identidade**: agrupar por `store.id` e manter IDs de compras e itens para não confundir homônimos ou registros repetidos.

Os requisitos e decisões correspondentes estão em [Spec](spec.md), [Grill](grill.md) e [Solutions](solutions.md).

## Project Structure

```text
frontend/
├── src/pages/StorePage.tsx
├── src/services/store.ts
├── src/services/purchase.ts
├── src/types/store.ts
├── src/types/purchase.ts
└── tests/
    ├── helpers.ts
    └── market-history*.spec.ts

backend/
└── APIs existentes das Features 013 e 014; sem alteração planejada

specs/016-market-history/
├── spec.md
├── grill.md
├── solutions.md
├── plan.md
└── tasks.md
```

**Structure Decision**: Integrar a consulta à página Markets e reutilizar os serviços, tipos e APIs existentes. Não criar módulo de backend nem persistir uma visão derivada.

## Validation and Quality Gates

Validar os cenários da Spec com Playwright, incluindo estabelecimentos homônimos, compras e itens repetidos, ordenação por data, empates, futuro, estados vazios e falhas. Confirmar também que nenhuma requisição de escrita é enviada.

Para a implementação futura, executar os gates exigidos pelo AI Handbook: Frontend Build, Backend Build, Unit Tests, Integration Tests, Playwright, ESLint, Checkstyle e Spotless; confirmar nas configurações do repositório que Dependabot permanece habilitado. Executar comandos npm em `frontend/` e Maven em `backend/`, com banco isolado quando necessário. Registrar resultados observados e não aguardar CI remoto.

Nenhum gate foi executado por este plano.

## Constitution Re-check

- **PASS**: a estratégia preserva a arquitetura e o boundary familiar existentes.
- **PASS**: o escopo continua somente de consulta e não antecipa recursos das Features 017 a 020.
- **PASS**: decisões de produto e técnica permanecem nos documentos de origem; o Plan descreve apenas execução, integração e validação.
