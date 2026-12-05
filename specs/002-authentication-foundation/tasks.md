---
description: "Tarefas de implementação da Feature 002 - Authentication Foundation"
---

# Tasks: Authentication Foundation

**Input**: Documentos de design em `/specs/002-authentication-foundation/`

**Pré-requisitos**: `plan.md`, `spec.md`, `grill.md` e `solutions.md`.

**Testes automatizados**: Não foram solicitados na spec. Os testes independentes de cada User Story abaixo são critérios de validação manual do comportamento, não tarefas para criar frameworks ou suites de teste.

**Organização**: Tarefas agrupadas por User Story para permitir implementação e validação incremental.

## Formato

`- [ ] [ID] [P?] [Story?] Descrição com caminho de arquivo`

- **[P]**: tarefa pode executar em paralelo com outra tarefa marcada [P], pois altera arquivos distintos e não depende de tarefa incompleta.
- **[US]**: tarefa pertence a uma User Story.
- Tarefas de setup e fundação não recebem rótulo de história.

## Phase 1: Setup

**Objetivo**: Preparar as dependências mínimas do backend e frontend sem alterar o escopo da feature.

- [X] T001 Adicionar ao `backend/pom.xml` as dependências necessárias de autenticação, JWT e hash seguro de senha.
- [X] T002 [P] Criar os tipos e serviços mínimos de autenticação no frontend em `frontend/src/services/auth.ts` e `frontend/src/types/auth.ts`.
- [X] T003 [P] Configurar o proxy da API em `frontend/vite.config.ts` para que registro, login, expiração do cookie e identidade protegida usem o backend existente.

## Phase 2: Foundational

**Objetivo**: Preparar persistência, configuração JWT e segurança HTTP que bloqueiam todas as histórias.

- [X] T004 Criar a tabela mínima de usuários no PostgreSQL por meio de `backend/src/main/resources/schema.sql`, com identificador, email normalizado único, hash da senha e data de criação.
- [X] T005 Criar a entidade e o repository mínimo de usuário em `backend/src/main/java/com/oraculum/backend/auth/User.java` e `backend/src/main/java/com/oraculum/backend/auth/UserRepository.java`.
- [X] T006 Criar a configuração JWT de 4 horas, emissão e validação em `backend/src/main/java/com/oraculum/backend/auth/JwtService.java` e `backend/src/main/resources/application.properties`.
- [X] T007 Configurar a segurança HTTP stateless mínima em `backend/src/main/java/com/oraculum/backend/auth/SecurityConfig.java`, sem sessão server-side ou revogação de token.
- [X] T008 Criar o filtro de autenticação JWT e o mecanismo de leitura do cookie HttpOnly em `backend/src/main/java/com/oraculum/backend/auth/JwtAuthenticationFilter.java`.

**Checkpoint**: Persistência de usuário, configuração JWT e validação HTTP estão prontas para todas as histórias.

## Phase 3: User Story 1 - Registrar uma conta (Priority: P1) - MVP

**Objetivo**: Permitir persistir uma conta mínima com email único e senha protegida por hash seguro.

**Teste independente**: Registrar um email novo com senha válida, tentar registrar novamente o mesmo email e confirmar que não há duplicidade ou criação parcial.

- [X] T009 [US1] Implementar validação de email, senha e normalização `trim() + lowercase` em `backend/src/main/java/com/oraculum/backend/auth/AuthValidator.java`.
- [X] T010 [US1] Implementar o serviço de registro com hash seguro em `backend/src/main/java/com/oraculum/backend/auth/AuthService.java`.
- [X] T011 [US1] Implementar `POST /auth/register` em `backend/src/main/java/com/oraculum/backend/auth/AuthController.java`.
- [X] T012 [P] [US1] Criar a interface mínima de registro em `frontend/src/App.tsx` e `frontend/src/services/auth.ts`.

**Checkpoint**: Uma pessoa consegue criar uma conta válida e o sistema impede email duplicado e senha fora da política.

## Phase 4: User Story 2 - Fazer login (Priority: P1)

**Objetivo**: Autenticar email e senha e entregar JWT válido em cookie HttpOnly.

**Teste independente**: Fazer login com credenciais válidas e inválidas e confirmar que somente as válidas produzem um cookie JWT utilizável.

- [X] T013 [US2] Implementar comparação segura da senha, resposta coerente de credenciais inválidas e emissão do JWT em `backend/src/main/java/com/oraculum/backend/auth/AuthService.java`.
- [X] T014 [US2] Implementar `POST /auth/login` em `backend/src/main/java/com/oraculum/backend/auth/AuthController.java`, configurando cookie HttpOnly com validade compatível com o JWT de 4 horas.
- [X] T015 [P] [US2] Criar a interface mínima de login em `frontend/src/App.tsx` e `frontend/src/services/auth.ts`.

**Checkpoint**: Credenciais válidas recebem JWT em cookie HttpOnly e credenciais inválidas não produzem token nem revelam se o email existe.

## Phase 5: User Story 3 - Acessar rotas protegidas (Priority: P1)

**Objetivo**: Permitir acesso protegido somente a JWT válido recebido pelo cookie.

**Teste independente**: Consultar `GET /auth/me` com cookie válido, sem cookie e com JWT inválido ou expirado, confirmando permitida ou rejeitada conforme o caso.

- [X] T016 [US3] Implementar a proteção da rota mínima `GET /auth/me` em `backend/src/main/java/com/oraculum/backend/auth/AuthController.java`.
- [X] T017 [US3] Implementar a leitura da identidade mínima autenticada pelo JWT em `backend/src/main/java/com/oraculum/backend/auth/AuthService.java`.
- [X] T018 [P] [US3] Consumir `GET /auth/me` no frontend em `frontend/src/services/auth.ts` e apresentar estado autenticado ou não autenticado em `frontend/src/App.tsx`.

**Checkpoint**: Somente JWT presente, válido e não expirado autoriza `GET /auth/me`; casos ausentes, malformados, inválidos e expirados são rejeitados.

## Phase 6: User Story 4 - Expirar o cookie JWT (Priority: P2)

**Objetivo**: Fornecer uma operação técnica stateless que instrua o navegador a expirar o cookie sem revogar ou invalidar JWT já emitido.

**Teste independente**: Solicitar a expiração do cookie, confirmar que o navegador deixa de enviá-lo e que uma rota protegida deixa de ser acessível pela interface sem revogar um JWT apresentado diretamente antes da expiração.

- [X] T019 [US4] Implementar `POST /auth/expire-cookie` em `backend/src/main/java/com/oraculum/backend/auth/AuthController.java`, expirando apenas o cookie no navegador sem estado server-side.
- [X] T020 [P] [US4] Adicionar a ação técnica de expiração do cookie em `frontend/src/App.tsx` e `frontend/src/services/auth.ts`.

**Checkpoint**: A operação expira o cookie no navegador e não cria logout stateful, blacklist, revogação ou invalidação server-side.

## Phase 7: Polish & Cross-Cutting Concerns

**Objetivo**: Conferir consistência de segurança, documentação e aderência estrita ao escopo da Feature 002.

- [X] T021 Revisar `backend/pom.xml`, `backend/src/main/resources/application.properties`, `backend/src/main/java/com/oraculum/backend/auth/` e `compose.yaml` para confirmar que não há credenciais, segredo JWT ou configuração sensível versionada em texto puro.
- [X] T022 Confirmar em `frontend/src/` que o JWT não é armazenado em localStorage e que não existem telas ou abstrações de perfil, papel, família ou integração externa.
- [X] T023 Executar o quickstart manual da Feature 002 validando registro, duplicidade, login, proteção da rota, expiração técnica do cookie e persistência após reinício dos serviços. Validação concluída em 2026-12-05: backend compilado e iniciado no Docker, registro e login HTTP confirmados, `/auth/me` validado, cookie expirado com `Max-Age=0`, proxy Vite validado e PostgreSQL persistindo usuários.
- [X] T024 Revisar `specs/002-authentication-foundation/` e `README.md` para confirmar consistência dos endpoints, escopo, normalização do email e documentação de validação.

## Dependências e Ordem de Execução

### Dependências entre fases

- **Setup (Phase 1)**: T001-T003 podem iniciar em paralelo após a definição dos documentos da feature.
- **Foundational (Phase 2)**: depende de T001 e prepara toda a implementação de autenticação. T004-T008 devem ser concluídas antes das histórias.
- **User Stories (Phase 3+)**: todas dependem da Phase 2.
- **Polish (Phase 7)**: depende de todas as histórias desejadas e da validação conjunta.

### Dependências entre User Stories

- **US1 (P1)**: depende da fundação T004-T005 e da regra de senha da fundação. Pode entregar o MVP de registro independentemente do login.
- **US2 (P1)**: depende de US1/T005 e da fundação JWT T006-T008. Entrega login e cookie, mas não depende da interface protegida.
- **US3 (P1)**: depende de US2/T006-T008 e usa `GET /auth/me`.
- **US4 (P2)**: depende de US2 e US3 e não revoga os tokens emitidos.

### Oportunidades de paralelismo

- T002 e T003 podem ser executadas junto com T001.
- T004 e T005 podem ser preparadas em paralelo após definir o modelo mínimo de usuário.
- Em US1, T012 pode ser desenvolvida em paralelo com T009-T011.
- Em US2, T015 pode ser desenvolvida em paralelo com T013-T014.
- Em US3, T018 pode ser desenvolvida em paralelo com T016-T017.
- Em US4, T020 pode ser desenvolvida em paralelo com T019.

## Estratégia Incremental

1. Concluir Setup e Foundacional para obter persistência, hash seguro, JWT e segurança HTTP mínimos.
2. Entregar US1 como primeiro MVP: registro persistido e proteção contra duplicidade.
3. Entregar US2: login válido com cookie HttpOnly de 4 horas.
4. Entregar US3: acesso protegido por JWT em `GET /auth/me`.
5. Entregar US4: expiração técnica do cookie sem revogação server-side.
6. Executar Polish, quickstart manual e revisão final do escopo.

## Notas

- **[P]** indica tarefas em arquivos diferentes sem dependência de outra tarefa incompleta.
- Testes automatizados não são exigidos pela spec; as tasks verificam comportamento por cenários manuais independentes.
- Esta lista define trabalho futuro; não implementa os arquivos descritos.
