---
description: "Tarefas de implementação da Feature 003 - Family Foundation"
---

# Tasks: Family Foundation

**Input**: Documentos de design em `/specs/003-family-foundation/`

**Pré-requisitos**: `plan.md`, `spec.md`, `grill.md` e `solutions.md`.

**Testes automatizados**: Não foram solicitados na spec. Os testes independentes de cada User Story abaixo são critérios de validação manual do comportamento, não tarefas para criar frameworks ou suites de teste.

**Organização**: Tarefas agrupadas por User Story para permitir implementação e validação incremental.

## Formato

`- [ ] [ID] [P?] [Story?] Descrição com caminho de arquivo`

- **[P]**: tarefa pode executar em paralelo com outra tarefa marcada [P], pois altera arquivos distintos e não depende de tarefa incompleta.
- **[US]**: tarefa pertence a uma User Story.
- Tarefas de setup e fundação não recebem rótulo de história.

## Phase 1: Setup

**Objetivo**: Preparar a estrutura mínima necessária para família e associação sem ampliar o domínio.

- [X] T001 [P] Criar os tipos e o serviço mínimo de família no frontend em `frontend/src/types/family.ts` e `frontend/src/services/family.ts`.

## Phase 2: Foundational

**Objetivo**: Preparar persistência e proteção HTTP que bloqueiam todas as histórias.

- [X] T002 Criar as tabelas mínima de família e associação no PostgreSQL em `backend/src/main/resources/schema.sql`, com identificador, nome, data de criação, usuário associado, família associada e unicidade de `user_id`.
- [X] T003 Criar a entidade `Family` e o registro mínimo de associação em `backend/src/main/java/com/oraculum/backend/family/Family.java` e `backend/src/main/java/com/oraculum/backend/family/UserFamily.java`.
- [X] T004 Criar o repository mínimo para famílias e associações em `backend/src/main/java/com/oraculum/backend/family/FamilyRepository.java`.
- [X] T005 Configurar `POST /families` e `GET /families/me` como rotas autenticadas em `backend/src/main/java/com/oraculum/backend/auth/SecurityConfig.java`, reutilizando o filtro JWT da Feature 002.

**Checkpoint**: Persistência mínima, unicidade por usuário e segurança HTTP estão prontas para todas as histórias.

## Phase 3: User Story 1 - Criar a primeira família (Priority: P1) - MVP

**Objetivo**: Permitir que uma pessoa autenticada sem família crie e persista uma família válida associada à própria conta.

**Teste independente**: Efetuar login em uma conta sem família, enviar um nome válido e confirmar que família e associação são persistidas e recuperáveis.

- [X] T006 [US1] Implementar a validação do nome de 2 a 50 caracteres após `trim()` em `backend/src/main/java/com/oraculum/backend/family/FamilyService.java`.
- [X] T007 [US1] Implementar em transação a criação da família e da associação ao usuário autenticado em `backend/src/main/java/com/oraculum/backend/family/FamilyService.java` e `backend/src/main/java/com/oraculum/backend/family/FamilyRepository.java`.
- [X] T008 [US1] Implementar `POST /families` em `backend/src/main/java/com/oraculum/backend/family/FamilyController.java`, obtendo o identificador somente da identidade JWT autenticada.
- [X] T009 [P] [US1] Criar o formulário mínimo de criação de família em `frontend/src/App.tsx` consumindo `frontend/src/services/family.ts`.

**Checkpoint**: Uma conta autenticada sem família cria uma única família válida e recebe a confirmação sem persistir dados parciais.

## Phase 4: User Story 2 - Consultar a família atual (Priority: P1)

**Objetivo**: Permitir que a pessoa autenticada consulte a família associada à própria conta.

**Teste independente**: Criar uma família e consultar `GET /families/me`; depois consultar uma conta sem família e confirmar uma resposta explícita de inexistência.

- [X] T010 [US2] Implementar a consulta da família pelo identificador autenticado em `backend/src/main/java/com/oraculum/backend/family/FamilyService.java` e `backend/src/main/java/com/oraculum/backend/family/FamilyRepository.java`.
- [X] T011 [US2] Implementar `GET /families/me` em `backend/src/main/java/com/oraculum/backend/family/FamilyController.java`, retornando identificador e nome ou indicação explícita de inexistência.
- [X] T012 [P] [US2] Consultar `GET /families/me` após autenticação e apresentar família existente ou estado sem família em `frontend/src/App.tsx` e `frontend/src/services/family.ts`.

**Checkpoint**: A conta autenticada recupera sua família após reinício e recebe estado público claro quando não possui família.

## Phase 5: User Story 3 - Impedir segunda família na fundação (Priority: P2)

**Objetivo**: Impedir segunda família por conta, inclusive em tentativas concorrentes.

**Teste independente**: Criar uma família e tentar outra com o mesmo usuário; repetir com duas solicitações simultâneas e confirmar somente uma família e um vínculo.

- [X] T013 [US3] Implementar a rejeição pública de criação quando a associação do usuário já existir em `backend/src/main/java/com/oraculum/backend/family/FamilyService.java`.
- [X] T014 [US3] Garantir que conflito de unicidade por `user_id` seja tratado sem confirmar uma segunda família em `backend/src/main/java/com/oraculum/backend/family/FamilyRepository.java` e `backend/src/main/java/com/oraculum/backend/family/FamilyController.java`.
- [X] T015 [P] [US3] Exibir no frontend uma mensagem mínima quando `POST /families` rejeitar uma segunda criação em `frontend/src/App.tsx` e `frontend/src/services/family.ts`.

**Checkpoint**: Uma conta não cria nem vincula uma segunda família em operações sequenciais ou concorrentes.

## Phase 6: Polish & Cross-Cutting Concerns

**Objetivo**: Conferir consistência de segurança, persistência e aderência estrita ao escopo da Feature 003.

- [X] T016 Revisar `backend/src/main/java/com/oraculum/backend/family/`, `backend/src/main/resources/schema.sql` e `backend/src/main/java/com/oraculum/backend/auth/SecurityConfig.java` para confirmar JWT obrigatório, unicidade por usuário e ausência de detalhes internos nas respostas.
- [X] T017 Revisar `frontend/src/` para confirmar que não existem telas ou abstrações de membros, convites, responsáveis, papéis, múltiplas famílias, edição ou exclusão.
- [X] T018 Executar o quickstart manual da Feature 003 validando criação, consulta, usuário sem família, autenticação ausente, segunda criação, concorrência, limites do nome e persistência após reinício dos serviços. Validação concluída em 2026-12-05: Docker compilou o backend com Java 21; frontend compilou; registro/login confirmados; usuário sem família recebeu 404; criação com trim recebeu 201; consulta recuperou a família; segunda criação recebeu 409; nome vazio recebeu 400; ausência de JWT foi rejeitada; família permaneceu após reinício do backend.
- [X] T019 Revisar `specs/003-family-foundation/` e `README.md` para confirmar consistência dos endpoints, escopo e estado de documentação da feature.

## Dependências e Ordem de Execução

### Dependências entre fases

- **Setup (Phase 1)**: T001 prepara os tipos e o serviço mínimo frontend.
- **Foundational (Phase 2)**: T002-T005 prepara persistência e segurança para todas as histórias.
- **User Stories (Phase 3+)**: todas dependem da Phase 2.
- **Polish (Phase 6)**: depende de todas as histórias desejadas e da validação conjunta.

### Dependências entre User Stories

- **US1 (P1)**: depende da fundação T002-T005 e entrega o MVP de criação persistida.
- **US2 (P1)**: depende da fundação T002-T005 e pode ser implementada após a persistência mínima.
- **US3 (P2)**: depende de US1 e da restrição única T002 para impedir criação duplicada sequencial e concorrente.

### Oportunidades de paralelismo

- T001 é independente da fundação backend e pode iniciar no Setup.
- T003 e T004 podem ser preparadas em paralelo após T002 definir o modelo físico.
- Em US1, T009 pode ser desenvolvida em paralelo com T006-T008.
- Em US2, T012 pode ser desenvolvida em paralelo com T010-T011.
- Em US3, T015 pode ser desenvolvida em paralelo com T013-T014.

## Estratégia Incremental

1. Concluir Setup e Foundacional para obter persistência, associação única e proteção JWT.
2. Entregar US1 como MVP: criação da primeira família válida.
3. Entregar US2: consulta da família atual e estado sem família.
4. Entregar US3: bloqueio de segunda criação, inclusive concorrente.
5. Executar Polish e quickstart manual sem expandir o domínio.

## Notas

- **[P]** indica tarefas em arquivos diferentes sem dependência de outra tarefa incompleta.
- Testes automatizados não são exigidos pela spec; as tasks verificam comportamento por cenários manuais independentes.
- Esta lista define trabalho futuro; não implementa os arquivos descritos.
