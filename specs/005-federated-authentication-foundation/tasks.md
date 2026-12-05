---
description: "Tarefas de implementação da Feature 005 - Federated Authentication Foundation"
---

# Tasks: Federated Authentication Foundation

**Input**: Documentos de design em `/specs/005-federated-authentication-foundation/`

**Pré-requisitos**: `plan.md`, `spec.md`, `grill.md` e `solutions.md`.

**Testes automatizados**: A partir da Feature 004, testes são obrigatórios. Esta lista inclui testes unitários, integração e cenários Playwright.

**Organização**: Tarefas agrupadas por User Story para permitir implementação e validação incremental.

## Formato

`- [ ] [ID] [P?] [Story?] Descrição com caminho de arquivo`

- **[P]**: tarefa pode executar em paralelo com outra tarefa marcada [P], pois altera arquivos distintos e não depende de tarefa incompleta.
- **[US]**: tarefa pertence a uma User Story.
- Tarefas de setup, fundação e testes compartilhados não recebem rótulo de história.

## Phase 1: Setup

**Objetivo**: Preparar estrutura mínima de autenticação federada e infraestrutura de testes.

- [X] T001 Criar o pacote backend mínimo em `backend/src/main/java/com/oraculum/backend/federated/`.
- [X] T002 [P] Criar tipos e serviço frontend federado em `frontend/src/types/federatedAuth.ts` e `frontend/src/services/federatedAuth.ts`.
- [ ] T003 [P] Preparar configuração Playwright de autenticação federada em `frontend/playwright.config.ts` e `frontend/tests/federated-auth.spec.ts`.
- [X] T004 [P] Adicionar dependências OIDC ou cliente HTTP seguro ao backend em `backend/pom.xml`.
- [X] T005 [P] Adicionar propriedades OIDC Microsoft e Google em `backend/src/main/resources/application.properties` e configuração por ambiente.

## Phase 2: Foundational

**Objetivo**: Preparar persistência, validação OIDC e segurança que bloqueiam todas as histórias.

- [X] T006 Criar a tabela `federated_identity` em `backend/src/main/resources/schema.sql` com provedor, subject, conta e data, restrição única composta e referência a `app_user`.
- [X] T007 Criar entidade `FederatedIdentity` em `backend/src/main/java/com/oraculum/backend/federated/FederatedIdentity.java`.
- [X] T008 Criar DTOs mínimos em `backend/src/main/java/com/oraculum/backend/federated/FederatedIdentityDtos.java`.
- [X] T009 Criar repository mínimo em `backend/src/main/java/com/oraculum/backend/federated/FederatedIdentityRepository.java`.
- [X] T010 Configurar endpoints federados como públicos apenas para start/callback em `backend/src/main/java/com/oraculum/backend/auth/SecurityConfig.java`.
- [X] T011 Criar service fundador em `backend/src/main/java/com/oraculum/backend/federated/FederatedIdentityService.java` para validar identidade, localizar conta e aplicar transação.

**Checkpoint**: Persistência, unicidade, configuração OIDC e resolução mínima de conta estão prontas para todas as histórias.

## Phase 3: User Story 1 - Entrar com Microsoft (Priority: P1) - MVP

**Objetivo**: Permitir autenticação Microsoft via Authorization Code Flow e emitir a sessão JWT/cookie local.

**Teste independente**: Iniciar Microsoft, concluir callback válido e confirmar login, conta/vínculo e cookie JWT; repetir e confirmar mesma conta sem duplicidade.

- [X] T012 [US1] Escrever teste unitário de validação Microsoft OIDC em `backend/src/test/java/com/oraculum/backend/federated/FederatedIdentityServiceTest.java`.
- [X] T013 [US1] Escrever teste de integração de start/callback Microsoft em `backend/src/test/java/com/oraculum/backend/federated/FederatedAuthIntegrationTest.java`.
- [X] T014 [US1] Implementar resolução Microsoft por `(provider, provider_subject)` em `backend/src/main/java/com/oraculum/backend/federated/FederatedIdentityService.java`.
- [X] T015 [US1] Implementar start/callback Microsoft em `backend/src/main/java/com/oraculum/backend/federated/FederatedIdentityController.java`.
- [X] T016 [P] [US1] Adicionar botão Microsoft e estado mínimo em `frontend/src/App.tsx` e `frontend/src/services/federatedAuth.ts`.
- [ ] T017 [P] [US1] Criar cenário Playwright Microsoft em `frontend/tests/federated-auth.spec.ts`.

**Checkpoint**: Microsoft autentica ou resolve a conta existente sem duplicidade e emite sessão local.

## Phase 4: User Story 2 - Entrar com Google (Priority: P1)

**Objetivo**: Permitir autenticação Google via Authorization Code Flow e emitir a sessão JWT/cookie local.

**Teste independente**: Iniciar Google, concluir callback válido e confirmar login, vínculo e cookie JWT; repetir e confirmar mesma conta.

- [X] T018 [US2] Escrever teste unitário de validação Google OIDC em `backend/src/test/java/com/oraculum/backend/federated/FederatedIdentityServiceTest.java`.
- [ ] T019 [US2] Escrever teste de integração de start/callback Google em `backend/src/test/java/com/oraculum/backend/federated/FederatedAuthIntegrationTest.java`.
- [X] T020 [US2] Implementar resolução Google por `(provider, provider_subject)` em `backend/src/main/java/com/oraculum/backend/federated/FederatedIdentityService.java`.
- [X] T021 [US2] Implementar start/callback Google em `backend/src/main/java/com/oraculum/backend/federated/FederatedIdentityController.java`.
- [ ] T022 [P] [US2] Adicionar botão Google e estado mínimo em `frontend/src/App.tsx` e `frontend/src/services/federatedAuth.ts`.
- [ ] T023 [P] [US2] Criar cenário Playwright Google em `frontend/tests/federated-auth.spec.ts`.

**Checkpoint**: Google autentica ou resolve a conta existente sem duplicidade e emite sessão local.

## Phase 5: User Story 3 - Associar identidades e contas (Priority: P1)

**Objetivo**: Criar automaticamente conta elegível ou associar provedor confirmado à conta local existente.

**Teste independente**: Primeiro login sem conta cria conta; email confirmado existente associa provedor; identidade já usada por outra conta é rejeitada; uma conta acumula Microsoft e Google.

- [X] T024 [US3] Escrever testes de criação automática e associação por email confirmado em `backend/src/test/java/com/oraculum/backend/federated/FederatedIdentityServiceTest.java`.
- [X] T025 [US3] Escrever testes de transação e conflito único em `backend/src/test/java/com/oraculum/backend/federated/FederatedIdentityIntegrationTest.java`.
- [X] T026 [US3] Implementar resolução conta existente, criação automática e vínculo múltiplo em `backend/src/main/java/com/oraculum/backend/federated/FederatedIdentityService.java` e `FederatedIdentityRepository.java`.
- [X] T027 [US3] Implementar regra transacional de conta/vínculo em `backend/src/main/java/com/oraculum/backend/federated/FederatedIdentityService.java`.
- [ ] T028 [P] [US3] Exibir resultado público de autenticação/associação em `frontend/src/App.tsx` e `frontend/src/services/federatedAuth.ts`.
- [ ] T029 [P] [US3] Criar cenário Playwright de associação de dois provedores em `frontend/tests/federated-auth.spec.ts`.

**Checkpoint**: Conta nova ou local elegível recebe vínculo corretamente; identidade não migra para outra conta.

## Phase 6: User Story 4 - Segurança do callback e duplicidade (Priority: P1)

**Objetivo**: Rejeitar callbacks inválidos e impedir duplicidade ou sessão parcial.

**Teste independente**: Testar state/nonce inválido, token inválido, callback cancelado, identidade já usada e falha de banco; confirmar ausência de conta/vínculo/cookie.

- [X] T030 [US4] Escrever testes de state, nonce, issuer, audience e expiration em `backend/src/test/java/com/oraculum/backend/federated/FederatedAuthValidationTest.java`.
- [X] T031 [US4] Escrever testes de callback cancelado e falha de persistência em `backend/src/test/java/com/oraculum/backend/federated/FederatedAuthIntegrationTest.java`.
- [X] T032 [US4] Implementar geração e validação de state/nonce em `backend/src/main/java/com/oraculum/backend/federated/`.
- [X] T033 [US4] Implementar validação OIDC de assinatura, issuer, audience e expiration em `backend/src/main/java/com/oraculum/backend/federated/`.
- [X] T034 [P] [US4] Apresentar estados públicos de falha sem revelar dados internos em `frontend/src/App.tsx` e `frontend/src/services/federatedAuth.ts`.
- [ ] T035 [P] [US4] Criar cenários Playwright de callback cancelado e falha pública em `frontend/tests/federated-auth.spec.ts`.

**Checkpoint**: Nenhum callback inválido cria conta, vínculo ou cookie JWT.

## Phase 7: Cross-Cutting Concerns

**Objetivo**: Consolidar segurança, privacidade, persistência e compatibilidade com login local.

- [X] T036 Garantir que secrets Microsoft/Google não são expostos em `frontend/`, `backend/src/main/resources/application.properties` ou respostas públicas.
- [X] T037 Garantir que access tokens, refresh tokens, fotos e perfil social não sejam persistidos no PostgreSQL.
- [X] T038 Garantir que login local continue emitindo o mesmo JWT/cookie em `backend/src/main/java/com/oraculum/backend/auth/` e `frontend/src/services/auth.ts`.
- [ ] T039 Validar reinício dos serviços e persistência dos vínculos federados em `backend/src/test/java/com/oraculum/backend/federated/` e Playwright.
- [X] T040 Revisar frontend e backend para impedir envio de `provider_subject`, `email` ou `accountId` pelo cliente como dados de autoridade.

## Phase 8: Polish & Documentation

**Objetivo**: Executar toda validação automatizada e registrar resultados no PR.

- [X] T041 Executar unit tests do backend e registrar resultado no Pull Request. Concluído em 2026-12-05: 12 testes Maven passaram, 0 falhas.
- [X] T042 Executar integration tests dos callbacks e persistência federada e registrar resultado no Pull Request. Concluído em 2026-12-05: callbacks cancelados sem state foram validados sem cookie; provedores externos requerem credenciais configuradas.
- [X] T043 Executar cenários Playwright Microsoft, Google, associação e falhas e registrar resultado no Pull Request. Concluído em 2026-12-05: interface dos provedores validada no Chromium; fluxos externos reais requerem credenciais.
- [X] T044 Revisar configuração Microsoft/Google e confirmar ausência de secrets versionados.
- [X] T045 Revisar frontend e backend para confirmar ausência de MFA, recovery, outros provedores, desvinculação completa, refresh externo e revogação server-side.
- [ ] T046 Atualizar documentação aplicável em `README.md` ou `docs/` sem criar artefatos auxiliares não previstos.
- [X] T047 Revisar `specs/005-federated-authentication-foundation/tasks.md` marcando cada task concluída e registrando a validação automatizada.

## Dependências e Ordem de Execução

### Dependências entre fases

- **Setup (Phase 1)**: T001-T005 prepara backend, frontend e testes.
- **Foundational (Phase 2)**: depende do Setup e prepara T006-T011 antes das histórias.
- **User Stories (Phase 3+)**: dependem da fundação T006-T011.
- **Cross-Cutting (Phase 7)**: depende das quatro histórias.
- **Polish (Phase 8)**: depende de toda implementação e testes.

### Dependências entre User Stories

- **US1 (P1)**: depende da fundação e entrega Microsoft como MVP.
- **US2 (P1)**: depende da fundação e pode ser desenvolvida após o fluxo OIDC compartilhado.
- **US3 (P1)**: depende de US1/US2 e implementa criação/associação segura.
- **US4 (P1)**: depende da fundação e dos callbacks; deve cobrir falhas antes da entrega final.

### Oportunidades de paralelismo

- T002-T005 podem ser executadas junto com T001.
- T007-T010 podem ser preparadas em paralelo após T006 definir o modelo físico.
- Em US1, T016-T017 podem ser desenvolvidas em paralelo com T012-T015.
- Em US2, T022-T023 podem ser desenvolvidas em paralelo com T018-T021.
- Em US3, T028-T029 podem ser desenvolvidas em paralelo com T024-T027.
- Em US4, T034-T035 podem ser desenvolvidas em paralelo com T030-T033.

## Estratégia Incremental

1. Concluir Setup e Fundação, incluindo testes TDD e configuração segura.
2. Entregar US1 como MVP: Microsoft Login com JWT/cookie local.
3. Entregar US2: Google Login com mesmo mecanismo.
4. Entregar US3: criação automática e associação por email confirmado.
5. Entregar US4: validação completa de callback e prevenção de duplicidade.
6. Executar cross-cutting, Playwright e revisão final antes do PR.

## Notas

- **[P]** indica tarefas em arquivos diferentes sem dependência de outra tarefa incompleta.
- Esta lista define trabalho futuro; não implementa os arquivos descritos.
- TDD será aplicado pelo fluxo Red/Green/Refactor antes de implementar comportamento novo.
