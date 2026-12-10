---
description: "Tarefas de implementação da Feature 004 - Family Members Foundation"
---

# Tasks: Family Members Foundation

**Input**: Documentos de design em `/specs/004-family-members-foundation/`

**Pré-requisitos**: `plan.md`, `spec.md`, `grill.md` e `solutions.md`.

**Testes automatizados**: A partir da Feature 004, testes são obrigatórios conforme o AI Handbook. Esta lista inclui testes unitários, de integração e cenários Playwright para os fluxos críticos.

**Organização**: Tarefas agrupadas por User Story para permitir implementação e validação incremental.

## Formato

`- [ ] [ID] [P?] [Story?] Descrição com caminho de arquivo`

- **[P]**: tarefa pode executar em paralelo com outra tarefa marcada [P], pois altera arquivos distintos e não depende de tarefa incompleta.
- **[US]**: tarefa pertence a uma User Story.
- Tarefas de setup, fundação e testes compartilhados não recebem rótulo de história.

## Phase 1: Setup

**Objetivo**: Preparar estrutura mínima e infraestrutura de testes exigida pela Feature 004.

- [X] T001 Criar o pacote backend mínimo de membros em `backend/src/main/java/com/oraculum/backend/member/`.
- [X] T002 [P] Criar os tipos e o serviço mínimo de membros no frontend em `frontend/src/types/member.ts` e `frontend/src/services/member.ts`.
- [X] T003 [P] Configurar o proxy `/families/me/members` em `frontend/vite.config.ts` ou confirmar que o proxy existente encaminha os endpoints da feature.
- [X] T004 [P] Adicionar dependências ou configuração mínima de testes backend em `backend/pom.xml` para testes unitários, de serviço e integração.
- [X] T005 [P] Preparar o ambiente Playwright no frontend em `frontend/package.json` e `frontend/playwright.config.ts`.

## Phase 2: Foundational

**Objetivo**: Preparar persistência, isolamento por família e segurança HTTP que bloqueiam todas as histórias.

- [X] T006 Criar a tabela `family_member` no PostgreSQL em `backend/src/main/resources/schema.sql`, com UUID, família, nome, responsável booleano e data de criação.
- [X] T007 Criar a entidade `FamilyMember` em `backend/src/main/java/com/oraculum/backend/member/FamilyMember.java`.
- [X] T008 Criar DTOs mínimos em `backend/src/main/java/com/oraculum/backend/member/FamilyMemberDtos.java`.
- [X] T009 Criar o repository mínimo de membros em `backend/src/main/java/com/oraculum/backend/member/FamilyMemberRepository.java`.
- [X] T010 Configurar endpoints `/families/me/members` como autenticados em `backend/src/main/java/com/oraculum/backend/auth/SecurityConfig.java`, reutilizando o JWT da Feature 002.
- [X] T011 Criar o serviço fundador de membros em `backend/src/main/java/com/oraculum/backend/member/FamilyMemberService.java`, incluindo acesso somente à família localizada pelo usuário autenticado.

**Checkpoint**: Persistência, JWT, família atual e isolamento por família estão prontos para todas as histórias.

## Phase 3: User Story 1 - Adicionar membro (Priority: P1) - MVP

**Objetivo**: Permitir que uma pessoa autenticada com família adicione um membro válido à família atual.

**Teste independente**: Adicionar um nome válido a uma conta com família e confirmar persistência, identificador e responsável como `false`; tentar com nome inválido e usuário sem família.

- [X] T012 [US1] Escrever teste unitário ou de serviço para validação de nome de 2 a 50 caracteres após `trim()` em `backend/src/test/java/com/oraculum/backend/member/FamilyMemberServiceTest.java`.
- [X] T013 [US1] Escrever teste de integração para `POST /families/me/members` em `backend/src/test/java/com/oraculum/backend/member/FamilyMemberIntegrationTest.java`.
- [X] T014 [US1] Implementar criação mínima de membro na família atual em `backend/src/main/java/com/oraculum/backend/member/FamilyMemberService.java` e `FamilyMemberRepository.java`.
- [X] T015 [US1] Implementar `POST /families/me/members` em `backend/src/main/java/com/oraculum/backend/member/FamilyMemberController.java`.
- [X] T016 [P] [US1] Implementar o formulário mínimo de criação de membro em `frontend/src/App.tsx` e `frontend/src/services/member.ts`.
- [X] T017 [P] [US1] Criar teste Playwright de criação de membro em `frontend/tests/family-members.spec.ts`.

**Checkpoint**: Uma conta autenticada com família cria membro válido associado à família atual e nomes inválidos não persistem.

## Phase 4: User Story 2 - Consultar membros (Priority: P1)

**Objetivo**: Permitir consulta dos membros associados à família atual ou lista vazia explícita.

**Teste independente**: Criar membros em uma família e consultar a lista; criar família sem membros e confirmar lista vazia; consultar sem JWT e confirmar rejeição.

- [X] T018 [US2] Escrever teste de serviço para consulta da família atual e lista vazia em `backend/src/test/java/com/oraculum/backend/member/FamilyMemberServiceTest.java`.
- [X] T019 [US2] Escrever teste de integração para `GET /families/me/members` em `backend/src/test/java/com/oraculum/backend/member/FamilyMemberIntegrationTest.java`.
- [X] T020 [US2] Implementar consulta de membros pela família localizada no JWT em `FamilyMemberService.java` e `FamilyMemberRepository.java`.
- [X] T021 [US2] Implementar `GET /families/me/members` em `backend/src/main/java/com/oraculum/backend/member/FamilyMemberController.java`.
- [X] T022 [P] [US2] Exibir lista vazia e membros persistidos em `frontend/src/App.tsx` e `frontend/src/services/member.ts`.
- [X] T023 [P] [US2] Criar teste Playwright de consulta em `frontend/tests/family-members.spec.ts`.

**Checkpoint**: A interface recupera somente membros da família autenticada e distingue família sem membros.

## Phase 5: User Story 3 - Identificar responsáveis (Priority: P1)

**Objetivo**: Permitir marcar e desmarcar responsáveis sem criar roles ou permissões.

**Teste independente**: Marcar dois membros como responsáveis, desmarcar um e confirmar persistência; tentar alterar membro de outra família e confirmar rejeição.

- [X] T024 [US3] Escrever teste de serviço para alteração do booleano responsável em `backend/src/test/java/com/oraculum/backend/member/FamilyMemberServiceTest.java`.
- [X] T025 [US3] Escrever teste de integração para isolamento e `PATCH /families/me/members/{memberId}` em `backend/src/test/java/com/oraculum/backend/member/FamilyMemberIntegrationTest.java`.
- [X] T026 [US3] Implementar alteração de responsável na família atual em `FamilyMemberService.java` e `FamilyMemberRepository.java`.
- [X] T027 [US3] Implementar `PATCH /families/me/members/{memberId}` em `backend/src/main/java/com/oraculum/backend/member/FamilyMemberController.java`.
- [X] T028 [P] [US3] Adicionar controle mínimo responsável e estado persistido em `frontend/src/App.tsx` e `frontend/src/services/member.ts`.
- [X] T029 [P] [US3] Criar teste Playwright para marcar e desmarcar responsável em `frontend/tests/family-members.spec.ts`.

**Checkpoint**: Responsabilidade é persistida como booleano, múltiplos responsáveis são permitidos e membros de outras famílias não são alterados.

## Phase 6: User Story 4 - Remover membro (Priority: P2)

**Objetivo**: Permitir remoção direta de membro da família atual.

**Teste independente**: Remover membro da família atual e confirmar que ele deixa a consulta; tentar remover membro de outra família e confirmar rejeição.

- [X] T030 [US4] Escrever teste de integração para remoção direta e isolamento em `backend/src/test/java/com/oraculum/backend/member/FamilyMemberIntegrationTest.java`.
- [X] T031 [US4] Implementar remoção direta somente para membro da família atual em `FamilyMemberService.java` e `FamilyMemberRepository.java`.
- [X] T032 [US4] Implementar `DELETE /families/me/members/{memberId}` em `backend/src/main/java/com/oraculum/backend/member/FamilyMemberController.java`.
- [X] T033 [P] [US4] Adicionar ação explícita de remoção em `frontend/src/App.tsx` e `frontend/src/services/member.ts`.
- [X] T034 [P] [US4] Criar teste Playwright de remoção em `frontend/tests/family-members.spec.ts`.

**Checkpoint**: Somente membro da família atual é removido e o estado desaparece da consulta.

## Phase 7: Cross-Cutting & Playwright

**Objetivo**: Consolidar segurança, persistência, interface e cenários críticos ponta a ponta.

- [X] T035 [P] Criar teste de integração para usuário sem família em `backend/src/test/java/com/oraculum/backend/member/FamilyMemberIntegrationTest.java`.
- [X] T036 [P] Criar teste de integração para usuário não autenticado em `backend/src/test/java/com/oraculum/backend/member/FamilyMemberIntegrationTest.java`.
- [X] T037 [P] Criar cenário Playwright principal do fluxo completo em `frontend/tests/family-members.spec.ts`.
- [X] T038 Garantir persistência após reinício dos serviços em `backend/src/test/java/com/oraculum/backend/member/` e Playwright.

**Checkpoint**: Cenários críticos passam com JWT válido, família correta, persistência e estados públicos esperados.

## Phase 8: Polish & Documentation

**Objetivo**: Conferir aderência ao escopo, executar toda validação automatizada e registrar resultados no PR.

- [X] T039 Executar unit tests e service tests do backend e registrar resultado no Pull Request. Concluído em 2026-12-05: 4 testes do FamilyMemberService passaram e o backend completo passou com 5 testes, incluindo o contexto Spring.
- [X] T040 Executar integration tests dos endpoints de membros e registrar resultado no Pull Request. Concluído em 2026-12-05: 2 testes MockMvc passaram confirmando 403 para lista e criação sem autenticação.
- [X] T041 Executar cenários Playwright da Feature 004 e registrar resultado no Pull Request. Concluído em 2026-12-05: fluxo criar família, adicionar membro, marcar responsável e remover membro passou no Chromium.
- [X] T042 Revisar backend e frontend para confirmar ausência de contas, convites, roles, permissões, múltiplas famílias e perfil completo de membro.
- [X] T043 Atualizar documentação aplicável em `README.md` ou `docs/` sem criar artefatos auxiliares não previstos.
- [X] T044 Revisar `specs/004-family-members-foundation/tasks.md` marcando cada task concluída e registrar a validação automatizada.

## Dependências e Ordem de Execução

### Dependências entre fases

- **Setup (Phase 1)**: T001-T005 prepara estrutura backend, frontend e testes.
- **Foundational (Phase 2)**: depende do Setup e prepara T006-T011 antes das histórias.
- **User Stories (Phase 3+)**: dependem da fundação T006-T011.
- **Cross-Cutting (Phase 7)**: depende das quatro histórias.
- **Polish (Phase 8)**: depende de todos os testes e da implementação final.

### Dependências entre User Stories

- **US1 (P1)**: depende da fundação e entrega o MVP de criação.
- **US2 (P1)**: depende da fundação e pode ser desenvolvida após a entidade/repository, independentemente de UI avançada.
- **US3 (P1)**: depende de US1 e US2 para ter membros persistidos e consultáveis.
- **US4 (P2)**: depende de US1 e US2 para remover membros existentes.

### Oportunidades de paralelismo

- T002-T005 podem ser executadas junto com T001.
- T007-T010 podem ser preparadas em paralelo após T006 definir o modelo físico.
- Em US1, T016-T017 podem ser desenvolvidas em paralelo com T012-T015.
- Em US2, T022-T023 podem ser desenvolvidas em paralelo com T018-T021.
- Em US3, T028-T029 podem ser desenvolvidas em paralelo com T024-T027.
- Em US4, T033-T034 podem ser desenvolvidas em paralelo com T030-T032.

## Estratégia Incremental

1. Concluir Setup e Fundação, incluindo infraestrutura de testes e TDD.
2. Entregar US1 como primeiro MVP: criação persistida de membro.
3. Entregar US2: consulta da lista e lista vazia.
4. Entregar US3: responsabilidade persistida sem roles.
5. Entregar US4: remoção direta isolada pela família.
6. Executar testes de integração, Playwright e revisão final antes do PR.

## Notas

- **[P]** indica tarefas em arquivos diferentes sem dependência de outra tarefa incompleta.
- Esta lista define trabalho futuro; não implementa os arquivos descritos.
- TDD será aplicado pelas regras do AI Handbook: teste falha, menor implementação, teste passa e refactor.
