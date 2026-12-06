---
description: "Tarefas de implementação da Feature 007 - CI Foundation"
---

# Tasks: CI Foundation

**Input**: [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md) e [plan.md](plan.md).

**Governança**: Estas tarefas são trabalho futuro. Implementar somente em `feat/*`, criada de `develop` após aprovação e merge dos artefatos da feature.

**TDD**: Para cada comportamento novo automatizável, escrever o teste, confirmar falha, implementar, confirmar sucesso e refatorar. Não substituir cenários integrados existentes por simulações.

**Formato**: `- [ ] T000 [P?] [US?] descrição com caminho`. `[P]` indica tarefas sem dependência entre si e com arquivos distintos.

## Phase 1: Setup

**Objetivo**: Confirmar pré-condições externas e preparar a implementação.

- [ ] T001 Confirmar com administrador a elegibilidade, habilitação e permissões do CodeQL para PRs comuns, forks e Dependabot; confirmar alertas e configuração aplicável do Dependabot e registrar evidências ou impedimentos em `specs/007-ci-foundation/tasks.md`, sem alterar assinatura, visibilidade ou permissões globais.
- [ ] T002 Após aprovação e merge da especificação, criar branch `feat/007-ci-foundation` a partir de `develop` atualizado e conferir os artefatos aprovados em `specs/007-ci-foundation/`.

**Checkpoint**: Se os serviços obrigatórios estiverem indisponíveis, registrar o impedimento e não considerar a feature concluída ou o gate aprovado.

## Phase 2: Foundational

**Objetivo**: Preparar seleção de testes e conectividade necessárias aos fluxos de CI.

- [ ] T003 Criar teste automatizado inicialmente falho para verificar que o proxy configurável em `frontend/vite.config.ts` preserva o destino padrão do Compose e encaminha ao backend configurado para CI, usando `frontend/tests/`.
- [ ] T004 Implementar em `frontend/vite.config.ts` a configuração do destino do backend com o padrão atual do Compose; executar o teste de T003 e refatorar sem alterar o comportamento local.
- [ ] T005 Definir em `backend/pom.xml` e documentar em `backend/HELP.md` a execução separada dos testes unitários e de integração existentes, incluindo o teste de contexto; detectar seleção vazia e testes não classificados, sem omitir classes existentes.
- [ ] T006 Preparar teste automatizado inicialmente falho para verificar que, em `frontend/tests/family-members.spec.ts`, a indisponibilidade dos serviços reais impede a aprovação do cenário integrado e que os testes existentes não são substituídos por mocks.

**Checkpoint**: T003-T004 seguem Red → Green → Refactor; T006 permanece em Red até a preparação dos serviços em T010.

## Phase 3: User Story 1 - Validar alterações automaticamente (P1)

**Objetivo**: Executar builds, testes e gates aplicáveis em PRs e atualizações de `develop`.

**Teste independente**: Em PR comum e PR apenas documental, identificar todos os gates da revisão; em atualização autorizada de `develop`, identificar builds e testes da revisão. Requer ambiente isolado e pré-condições externas disponíveis.

### Testes antes da implementação

- [ ] T007 [US1] Criar teste automatizado inicialmente falho em `scripts/ci/tests/ci-events.test.mjs` para eventos de PR aberto, atualizado e reaberto, PR apenas documental e atualização de `develop`, verificando os conjuntos de validações exigidos.
- [ ] T008 [P] [US1] Preparar testes inicialmente falhos das configurações de ESLint, Checkstyle e Spotless com exemplos inválidos temporários e dos analisadores OWASP com indisponibilidade controlada, usando os pontos de entrada em `frontend/package.json` e `backend/pom.xml`; confirmar que violações e falhas são detectadas.

### Implementação

- [ ] T009 [US1] Criar `.github/workflows/ci.yml` com eventos de PR sem filtros excludentes e `push` em `develop`, Node compatível com o projeto, Java 21, `npm ci`, build frontend e build backend; executar os testes pertinentes de T007.
- [ ] T010 [US1] Em `.github/workflows/ci.yml`, executar testes unitários e de integração de T005 e todos os cenários em `frontend/tests/`; preparar PostgreSQL efêmero, backend, frontend e Chromium, verificar prontidão e comunicação, executar T006 em Green e manter os cenários integrados reais.
- [ ] T011 [US1] Disponibilizar ESLint para React/TypeScript em `frontend/package.json`, `frontend/package-lock.json` e `frontend/eslint.config.js`; adicionar comando local e execução em `.github/workflows/ci.yml`, mantendo Oxlint e validando T008.
- [ ] T012 [US1] Disponibilizar Checkstyle e Spotless em `backend/pom.xml` e configurações necessárias em `backend/`; executar verificações separadas em `.github/workflows/ci.yml`, cobrindo produção e testes, sem correção automática na CI; validar T008.
- [ ] T013 [US1] Configurar OWASP Dependency Check 13.0.0: plugin Maven em `backend/pom.xml` para backend e CLI assinada da mesma versão em `.github/workflows/ci.yml` para o lockfile frontend; verificar analisadores, cobertura, relatórios separados e T008, sem exigir credencial pessoal ou aplicar bloqueio por severidade da Feature 008.
- [ ] T014 [US1] Após T001 confirmar disponibilidade, configurar CodeQL em `.github/workflows/ci.yml` para Java e JavaScript/TypeScript, build Java quando necessário, publicação no Code Scanning e permissões mínimas; identificar impedimentos em forks e PRs do Dependabot sem executar código não confiável com privilégios elevados.
- [ ] T015 [US1] Em `.github/workflows/ci.yml`, garantir que os gates independentes de PR executem apesar de falhas de outros gates e que `develop` execute os builds e testes exigidos; conferir T007 em Green e refatorar.

**Checkpoint**: US1 só é aceita quando todos os gates exigidos, inclusive CodeQL, executam com resultados identificáveis.

## Phase 4: User Story 2 - Consultar resultados e diagnosticar falhas (P1)

**Objetivo**: Tornar resultados e diagnósticos associados à revisão compreensíveis, sem sucesso aparente.

**Teste independente**: Comparar uma execução bem-sucedida e outra com falha ou dependência indisponível, identificando revisão, etapa, causa disponível e resultado geral.

### Testes antes da implementação

- [ ] T016 [US2] Criar testes unitários inicialmente falhos em `scripts/ci/tests/check-results.test.mjs` para resultado geral em PR e `develop`: todos aprovados, falha, ausente, `skipped`, cancelado e gates não aplicáveis a `develop`.

### Implementação

- [ ] T017 [US2] Implementar agregação mínima em `scripts/ci/check-results.mjs` e integrá-la em `.github/workflows/ci.yml` para avaliar explicitamente todos os resultados obrigatórios do evento, sem converter falhas ou ausências em sucesso; confirmar T016 em Green.
- [ ] T018 [US2] Em `.github/workflows/ci.yml`, identificar a revisão do PR e a revisão efetivamente testada quando distintas; publicar diagnósticos e relatórios disponíveis também após falha, sem mascarar a conclusão original ou divulgar segredos.
- [ ] T019 [US2] Executar testes de T016 e validar em `.github/workflows/ci.yml` falhas controladas, dependência indisponível e cancelamento, distinguindo etapas falhas, impedidas e não executadas.

**Checkpoint**: Falhas de validações obrigatórias geram falha geral; ausência, interrupção e cancelamento nunca aparecem como aprovação.

## Phase 5: User Story 3 - Executar validações em ambiente isolado (P2)

**Objetivo**: Garantir isolamento dos dados, ausência de contas pessoais e preservação do desenvolvimento local.

**Teste independente**: Executar integração e Playwright em ambiente descartável sem credenciais pessoais ou de produção e confirmar que o cenário integrado usa frontend, backend e banco reais.

### Testes antes da implementação

- [ ] T020 [US3] Criar teste automatizado inicialmente falho em `scripts/ci/tests/ci-isolation.test.mjs` para configuração de teste isolada, ausência de credenciais pessoais obrigatórias e falha explícita quando uma dependência real não estiver pronta.

### Implementação

- [ ] T021 [US3] Ajustar `.github/workflows/ci.yml` para usar somente banco efêmero e valores de teste para banco e JWT, sem persistir dados entre execuções ou expor segredos em logs e relatórios; confirmar T020 em Green.
- [ ] T022 [US3] Verificar em `frontend/tests/federated-auth.spec.ts` e `backend/src/test/` que os testes federados existentes não exigem conta Google pessoal; executar o fluxo integrado de `frontend/tests/family-members.spec.ts` contra serviços reais.
- [ ] T023 [US3] Validar `compose.yaml` e `frontend/vite.config.ts` com configuração padrão de desenvolvimento, confirmando que os ajustes de CI não alteram a conectividade local nem os contratos de autenticação e Family.

**Checkpoint**: O ambiente de CI é descartável e não acessa dados de desenvolvimento ou produção.

## Phase 6: Polish & Cross-Cutting Concerns

- [ ] T024 Atualizar `frontend/README.md` e `backend/HELP.md` com comandos de validação, pré-requisitos de teste, diagnósticos e limitações de CodeQL e Dependabot, sem documentar credenciais reais.
- [ ] T025 Executar em `frontend/` e `backend/` os builds, testes unitários e de integração, Playwright, ESLint, Checkstyle, Spotless e OWASP; conferir relatórios de ambos os componentes e executar os testes de `scripts/ci/tests/`.
- [ ] T026 Validar `.github/workflows/ci.yml` em PR real, incluindo alteração somente documental, atualização de PR, resultados e revisões, CodeQL nas duas linguagens e ausência de segredos nos diagnósticos.
- [ ] T027 Após integração autorizada via PR, verificar em `.github/workflows/ci.yml` a execução de atualização de `develop`; registrar resultados e eventuais impedimentos em `specs/007-ci-foundation/tasks.md`.
- [ ] T028 Confirmar em `specs/007-ci-foundation/spec.md` e `.github/workflows/ci.yml` os critérios SC-001 a SC-005, Dependabot habilitado e ausência de alterações em proteção de branches, permissões globais ou políticas de merge; não declarar aceitação completa enquanto qualquer pré-condição ou gate estiver pendente.

## Dependências e Ordem

- Setup precede implementação. T001 é pré-condição para T014 e para aceitação completa; impedimentos externos devem ser reportados explicitamente.
- Fundação precede US1; T003 precede T004, T005 precede T010 e T006 precede T010.
- US1 fornece os resultados consumidos por US2; T016 precede T017, que depende dos jobs de US1. US3 valida e completa o isolamento preparado em T010; T020 precede T021.
- T007 precede T009 e T015; T008 precede T011, T012 e T013. Cada teste deve falhar antes da implementação correspondente e passar depois.
- As alterações em `.github/workflows/ci.yml` são sequenciais para evitar conflitos; a validação final depende de todas as histórias e pré-condições.

## Oportunidades de Paralelismo

- Após T002 e respeitando TDD, T008 pode ser preparado em paralelo com T007, pois envolve configurações de ferramentas distintas do teste de eventos.
- Em US2, a análise de diagnósticos e a preparação dos cenários de falha podem ocorrer em paralelo à revisão dos resultados de US1, sem edição concorrente do workflow.
- Em US3, a inspeção dos testes federados de T022 pode ocorrer em paralelo à preparação de T020, sem alteração dos mesmos arquivos.
- Tarefas que editam `backend/pom.xml`, `frontend/package.json` ou `.github/workflows/ci.yml` devem ser coordenadas e não são marcadas como paralelas entre si.

## Estratégia Incremental

1. Confirmar pré-condições e fundação; iniciar com os testes em Red.
2. Entregar US1 como incremento inicial de CI, incluindo todos os gates previstos e serviços reais de teste.
3. Completar US2 para diagnósticos e consolidação confiáveis; completar US3 para validação explícita do isolamento.
4. Executar a validação integral local e no GitHub. Este incremento não inclui deploy nem configuração de bloqueios de merge.
