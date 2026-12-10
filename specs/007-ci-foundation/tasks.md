---
description: "Tarefas de implementação da Feature 007 - CI Foundation"
---

# Tasks: CI Foundation

**Input**: [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md) e [plan.md](plan.md).

**Governança**: Estas tarefas são trabalho futuro. Implementar somente em `feat/*`, criada de `develop` após aprovação e merge dos artefatos da feature.

**TDD**: Para cada comportamento novo automatizável, escrever o teste, confirmar falha, implementar, confirmar sucesso e refatorar. Não substituir cenários integrados existentes por simulações.

**Formato**: `- [ ] T000 [P?] [US?] descrição com caminho`. `[P]` indica tarefas sem dependência entre si e com arquivos distintos.

**Revisão documental**: T001-T028 e suas evidências registram a implementação e a aceitação anteriores; T029-T035 registram a implementação e validação da exceção documental.

## Phase 1: Setup

**Objetivo**: Confirmar pré-condições externas e preparar a implementação.

- [X] T001 Confirmar com administrador os alertas e a configuração aplicável do Dependabot e registrar evidências ou impedimentos em `specs/007-ci-foundation/tasks.md`, sem alterar assinatura, visibilidade ou permissões globais.
- [X] T002 Após aprovação e merge da especificação, criar branch `feat/007-ci-foundation` a partir de `develop` atualizado e conferir os artefatos aprovados em `specs/007-ci-foundation/`.

**Verificação T001 (06/12/2026)**: O proprietário confirmou que o Dependabot está ativo, e a API confirmou alertas habilitados. As atualizações de segurança automáticas estão desabilitadas e são uma configuração distinta dos alertas.

## Phase 2: Foundational

**Objetivo**: Preparar seleção de testes e conectividade necessárias aos fluxos de CI.

- [X] T003 Criar teste automatizado inicialmente falho para verificar que o proxy configurável em `frontend/vite.config.ts` preserva o destino padrão do Compose e encaminha ao backend configurado para CI, usando `frontend/tests/`.
- [X] T004 Implementar em `frontend/vite.config.ts` a configuração do destino do backend com o padrão atual do Compose; executar o teste de T003 e refatorar sem alterar o comportamento local.
- [X] T005 Definir em `backend/pom.xml` e documentar em `backend/HELP.md` a execução separada dos testes unitários e de integração existentes, incluindo o teste de contexto; detectar seleção vazia e testes não classificados, sem omitir classes existentes.
- [X] T006 Preparar teste automatizado inicialmente falho para verificar que, em `frontend/tests/family-members.spec.ts`, a indisponibilidade dos serviços reais impede a aprovação do cenário integrado e que os testes existentes não são substituídos por mocks.

**Checkpoint**: T003-T004 seguem Red → Green → Refactor; T006 permanece em Red até a preparação dos serviços em T010.

## Phase 3: User Story 1 - Validar alterações automaticamente (P1)

**Objetivo**: Executar builds, testes e gates aplicáveis em PRs e atualizações de `develop`.

**Teste independente**: Em PR não exclusivamente documental, identificar todos os gates da revisão; em PR exclusivamente documental, identificar as validações reduzidas; em atualização autorizada de `develop`, identificar builds e testes da revisão. Requer ambiente isolado e pré-condições externas disponíveis.

### Testes antes da implementação

- [X] T007 [US1] Atualizar o teste automatizado em `scripts/ci/tests/ci-events.test.mjs` para eventos de PR aberto, atualizado e reaberto, PR apenas documental e atualização de `develop`, verificando os conjuntos de validações exigidos; confirmar falha antes de concluir as alterações correspondentes na CI.
- [X] T008 [P] [US1] Preparar testes inicialmente falhos das configurações de ESLint, Checkstyle e Spotless com exemplos inválidos temporários, usando os pontos de entrada em `frontend/package.json` e `backend/pom.xml`; confirmar que violações e falhas são detectadas.

### Implementação

- [X] T009 [US1] Criar `.github/workflows/ci.yml` com eventos de PR sem filtros excludentes e `push` em `develop`, Node compatível com o projeto, Java 21, `npm ci`, build frontend e build backend; executar os testes pertinentes de T007.
- [X] T010 [US1] Em `.github/workflows/ci.yml`, executar testes unitários e de integração de T005 e todos os cenários em `frontend/tests/`; preparar PostgreSQL efêmero, backend, frontend e Chromium, verificar prontidão e comunicação, executar T006 em Green e manter os cenários integrados reais.
- [X] T011 [US1] Disponibilizar ESLint para React/TypeScript em `frontend/package.json`, `frontend/package-lock.json` e `frontend/eslint.config.js`; adicionar comando local e execução em `.github/workflows/ci.yml`, mantendo Oxlint e validando T008.
- [X] T012 [US1] Disponibilizar Checkstyle e Spotless em `backend/pom.xml` e configurações necessárias em `backend/`; executar verificações separadas em `.github/workflows/ci.yml`, cobrindo produção e testes, sem correção automática na CI; validar T008.
- [X] T015 [US1] Em `.github/workflows/ci.yml`, garantir que os gates independentes de PR executem apesar de falhas de outros gates e que `develop` execute os builds e testes exigidos; remover estados pendentes relativos a gates fora do escopo e validar T007.

**Checkpoint**: US1 só é aceita quando todos os gates exigidos executam com resultados identificáveis.

## Phase 4: User Story 2 - Consultar resultados e diagnosticar falhas (P1)

**Objetivo**: Tornar resultados e diagnósticos associados à revisão compreensíveis, sem sucesso aparente.

**Teste independente**: Comparar uma execução bem-sucedida e outra com falha ou dependência indisponível, identificando revisão, etapa, causa disponível e resultado geral.

### Testes antes da implementação

- [X] T016 [US2] Criar testes unitários inicialmente falhos em `scripts/ci/tests/check-results.test.mjs` para resultado geral em PR e `develop`: todos aprovados, falha, ausente, `skipped`, cancelado e gates não aplicáveis a `develop`.

### Implementação

- [X] T017 [US2] Implementar agregação mínima em `scripts/ci/check-results.mjs` e integrá-la em `.github/workflows/ci.yml` para avaliar explicitamente todos os resultados obrigatórios do evento, sem converter falhas ou ausências em sucesso; confirmar T016 em Green.
- [X] T018 [US2] Em `.github/workflows/ci.yml`, identificar a revisão do PR e a revisão efetivamente testada quando distintas; publicar diagnósticos e relatórios disponíveis também após falha, sem mascarar a conclusão original ou divulgar segredos.
- [X] T019 [US2] Executar testes de T016 e validar em `.github/workflows/ci.yml` falhas controladas, dependência indisponível e cancelamento, distinguindo etapas falhas, impedidas e não executadas.

**Evidência T019**: Os testes de T016 passaram na validação local de T025. No PR experimental #31, fechado sem merge, a execução [47605238402](https://github.com/rafaelzingra/oraculum/actions/runs/47605238402) identificou falhas controladas de build, teste unitário e ESLint, além da indisponibilidade da dependência do Playwright; as etapas impedidas não foram apresentadas como aprovadas e o resultado geral falhou. A execução [47605405167](https://github.com/rafaelzingra/oraculum/actions/runs/47605405167) terminou cancelada, sem resultado geral de sucesso.

**Checkpoint**: Falhas de validações obrigatórias geram falha geral; ausência, interrupção e cancelamento nunca aparecem como aprovação.

## Phase 5: User Story 3 - Executar validações em ambiente isolado (P2)

**Objetivo**: Garantir isolamento dos dados, ausência de contas pessoais e preservação do desenvolvimento local.

**Teste independente**: Executar integração e Playwright em ambiente descartável sem credenciais pessoais ou de produção e confirmar que o cenário integrado usa frontend, backend e banco reais.

### Testes antes da implementação

- [X] T020 [US3] Criar teste automatizado inicialmente falho em `scripts/ci/tests/ci-isolation.test.mjs` para configuração de teste isolada, ausência de credenciais pessoais obrigatórias e falha explícita quando uma dependência real não estiver pronta.

### Implementação

- [X] T021 [US3] Ajustar `.github/workflows/ci.yml` para usar somente banco efêmero e valores de teste para banco e JWT, sem persistir dados entre execuções ou expor segredos em logs e relatórios; confirmar T020 em Green.
- [X] T022 [US3] Verificar em `frontend/tests/federated-auth.spec.ts` e `backend/src/test/` que os testes federados existentes não exigem conta Google pessoal; executar o fluxo integrado de `frontend/tests/family-members.spec.ts` contra serviços reais.
- [X] T023 [US3] Validar `compose.yaml` e `frontend/vite.config.ts` com configuração padrão de desenvolvimento, confirmando que os ajustes de CI não alteram a conectividade local nem os contratos de autenticação e Family.

**Checkpoint**: O ambiente de CI é descartável e não acessa dados de desenvolvimento ou produção.

## Phase 6: Polish & Cross-Cutting Concerns

- [X] T024 Atualizar `frontend/README.md` e `backend/HELP.md` com comandos de validação, pré-requisitos de teste, diagnósticos e limitações de Dependabot, sem documentar credenciais reais.
- [X] T025 Executar em `frontend/` e `backend/` os builds, testes unitários e de integração, Playwright, ESLint, Checkstyle e Spotless; conferir relatórios de ambos os componentes e executar os testes de `scripts/ci/tests/`.
- [X] T026 Validar `.github/workflows/ci.yml` em PR real, incluindo alteração somente documental, atualização de PR, resultados e revisões e ausência de segredos nos diagnósticos.
- [X] T027 Após integração autorizada via PR, verificar em `.github/workflows/ci.yml` a execução de atualização de `develop`; registrar resultados e eventuais impedimentos em `specs/007-ci-foundation/tasks.md`.
- [X] T028 Confirmar em `specs/007-ci-foundation/spec.md` e `.github/workflows/ci.yml` os critérios SC-001 a SC-005, Dependabot habilitado e ausência de alterações em proteção de branches, permissões globais ou políticas de merge; não declarar aceitação completa enquanto qualquer pré-condição ou gate estiver pendente.

**Evidência T027 (06/12/2026)**: Após o merge do PR #29, a execução [47604852868](https://github.com/rafaelzingra/oraculum/actions/runs/47604852868) para a revisão `28e0d8a468d2fe525c1cc02ec3a4fd904aa0c176` aprovou os builds, testes unitários, integração, Playwright e resultado geral. ESLint, Checkstyle e Spotless foram ignorados conforme previsto para `develop`.

**Evidência T026**: No PR somente documental #30, a execução inicial [47605201145](https://github.com/rafaelzingra/oraculum/actions/runs/47605201145), referente à revisão `560ddd78bae91482ff1039be43b19ec1ac1d5635`, e a execução após atualização [47605517415](https://github.com/rafaelzingra/oraculum/actions/runs/47605517415), referente à revisão `9a73c0eef04ec8368864aa712ede18bf5f19e396`, aprovaram todos os jobs exigidos. Logs e relatórios das execuções de aceitação e dos testes de falha foram verificados; uma busca por padrões comuns de credenciais não encontrou ocorrências, sem garantir a detecção de todos os formatos possíveis.

**Evidência histórica T028**: Na versão anterior dos critérios, SC-001 e SC-002 foram verificados no PR de implementação #29 ([47604605040](https://github.com/rafaelzingra/oraculum/actions/runs/47604605040), revisão `bebf0dbd555d64a076d605044d7a627d3d05dd22`) e no PR documental e sua atualização, registrados em T026. SC-003 foi verificado pelas falhas e cancelamento registrados em T019. SC-004 foi verificado pelas execuções completas com banco efêmero e valores descartáveis de teste, sem conta pessoal. SC-005 foi verificado em T027. Os alertas do Dependabot estão habilitados, conforme T001; a implementação não configurou proteção de branches, permissões globais ou políticas de merge.

## Phase 7: Revisão - Validação reduzida para documentação

**Objetivo**: Reduzir apenas a validação de PRs comprovadamente exclusivos de documentação, sem dispensar gates para código ou alterações incertas.

- [X] T029 Confirmar e registrar em `specs/007-ci-foundation/tasks.md` o alinhamento prévio da governança de precedência superior para a exceção documental; não alterar esses documentos nesta revisão nem iniciar a implementação antes do alinhamento.
- [X] T030 Em `scripts/ci/tests/ci-events.test.mjs`, criar testes inicialmente falhos para classificação de PR documental, código, misto, workflow, configuração, dependências, caminhos desconhecidos, exclusões, renomeações em ambos os sentidos, mudanças de tipo, links simbólicos, submódulos, lista vazia ou incompleta, falha de consulta e atualização de escopo.
- [X] T031 Em `scripts/ci/tests/check-results.test.mjs`, criar testes inicialmente falhos para agregação documental, completa e `develop`, incluindo validação documental falha, classificação incerta, gate obrigatório ausente, cancelado ou ignorado e gates documentais não aplicáveis.
- [X] T032 Em `.github/workflows/ci.yml` e `scripts/ci/`, implementar classificação conservadora da revisão completa e validação documental de integridade do diff conforme `solutions.md`; em erro ou incerteza executar o conjunto completo ou falhar explicitamente; confirmar T030 em Green.
- [X] T033 Em `scripts/ci/check-results.mjs` e `.github/workflows/ci.yml`, agregar os resultados aplicáveis por evento e classificação comprovada, distinguindo gates não aplicáveis de ausentes; confirmar T031 em Green e refatorar.
- [X] T034 Validar `.github/workflows/ci.yml` em PRs reais documental, de código e misto, incluindo atualização de escopo; registrar em `specs/007-ci-foundation/tasks.md` revisões, resultados e evidências de que builds, integração e Playwright não são exigidos apenas no PR documental.
- [X] T035 Validar em `specs/007-ci-foundation/tasks.md` os critérios revisados, a execução completa em PR não documental e os cenários de falha de classificação, preservando `develop`, TDD, Dependabot e a separação da Feature 008; não declarar aceitação enquanto houver pré-condições ou validações pendentes.

**Evidência T029**: O PR #35 atualizou o AI Handbook para permitir validações reduzidas exclusivamente documentais; a alteração foi integrada a `develop` no commit `2b76357287382f21509ad46f7a3681e48e2797a9`.

**Evidência T030-T033**: Os testes de classificação e agregação falharam antes da implementação e passaram depois, juntamente com os testes de isolamento e relatórios. A classificação usa o verificador da revisão base; se ele ainda não existir, o PR executa o conjunto completo.

**Evidência T034**: O PR de implementação #36 executou todos os gates na revisão `e5f50649940e98bfd00195caaebee1291b5bb151` ([47684856237](https://github.com/rafaelzingra/oraculum/actions/runs/47684856237)). No PR experimental #37, a revisão exclusivamente documental `12e2e5b6b1d4a46760baa2ee7e7d3cea9b9c8174` aprovou a validação documental, com os demais gates não aplicáveis ([47684909041](https://github.com/rafaelzingra/oraculum/actions/runs/47684909041)); após atualização para a revisão mista `d541f136f5d6678f2a13beb961a32c565f42eb77`, todos os gates de PR foram executados e aprovados ([47685005878](https://github.com/rafaelzingra/oraculum/actions/runs/47685005878)). O PR misto #38 também executou todos os gates na revisão `972b539a0c31c3593da24e8c656c6002e8ef831d` ([47684967746](https://github.com/rafaelzingra/oraculum/actions/runs/47684967746)). Os PRs #37 e #38 foram fechados sem merge.

**Evidência T035**: Após o merge do PR #36, a execução [47724266723](https://github.com/rafaelzingra/oraculum/actions/runs/47724266723), na revisão `808d56d6e3dc8fb14570c521ef1d2ccedd258f4e` de `develop`, aprovou classificação, builds, testes unitários, integração, Playwright e resultado geral. ESLint, Checkstyle, Spotless e validação documental foram identificados como não aplicáveis nesse evento. Os cenários de PR e a reclassificação estão registrados em T034; as falhas de classificação e agregação foram verificadas pelos testes de T030-T033.

## Dependências e Ordem

- T002 precede os demais trabalhos; T001 registra a confirmação do Dependabot.
- Fundação precede US1; T003 precede T004, T005 precede T010 e T006 precede T010.
- US1 fornece os resultados consumidos por US2; T016 precede T017, que depende dos jobs disponíveis. US3 valida e completa o isolamento preparado em T010; T020 precede T021.
- T007 atualizado precede T015; T008 precedeu T011 e T012. Cada teste deve falhar antes da implementação correspondente e passar depois.
- As alterações em `.github/workflows/ci.yml` são sequenciais para evitar conflitos; a validação final depende de todas as histórias e pré-condições.
- T029 precede a implementação da revisão; T030 e T031 precedem T032 e T033 conforme TDD. T034 e T035 dependem de T032 e T033 e das validações aplicáveis.

## Oportunidades de Paralelismo

- Após T002 e respeitando TDD, T008 pode ser preparado em paralelo com T007, pois envolve configurações de ferramentas distintas do teste de eventos.
- Em US2, a análise de diagnósticos e a preparação dos cenários de falha podem ocorrer em paralelo à revisão dos resultados de US1, sem edição concorrente do workflow.
- Em US3, a inspeção dos testes federados de T022 pode ocorrer em paralelo à preparação de T020, sem alteração dos mesmos arquivos.
- Tarefas que editam `backend/pom.xml`, `frontend/package.json` ou `.github/workflows/ci.yml` devem ser coordenadas e não são marcadas como paralelas entre si.

## Estratégia Incremental

1. Registrar pré-condições e preparar a fundação; iniciar com os testes em Red.
2. Implementar os componentes de US1 e os serviços reais de teste.
3. Completar US2 para diagnósticos e consolidação confiáveis; completar US3 para validação explícita do isolamento.
4. Executar a validação integral local e no GitHub. Este incremento não inclui deploy nem configuração de bloqueios de merge.
