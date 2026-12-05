---
description: "Tarefas de implementação da Feature 001 - Local Development Environment"
---

# Tasks: Local Development Environment

**Input**: Documentos de design em `/specs/001-local-development-environment/`

**Pré-requisitos**: `plan.md`, `spec.md`, `grill.md` e `solutions.md`.

**Testes automatizados**: Não foram solicitados na spec. Os testes independentes de cada User Story abaixo são critérios de validação manual do comportamento, não tarefas para criar frameworks ou suites de teste.

**Organização**: Tarefas agrupadas por User Story para permitir validação incremental.

## Formato

`- [ ] [ID] [P?] [Story?] Descrição com caminho de arquivo`

- **[P]**: tarefa pode executar em paralelo com outra tarefa marcada [P], pois altera arquivos distintos e não depende de tarefa incompleta.
- **[US]**: tarefa pertence a uma User Story e usa o número correspondente à spec.
- Tarefas de setup e fundação não recebem rótulo de história.

## Phase 1: Setup

**Objetivo**: Inicializar os projetos frontend e backend e seus contextos de desenvolvimento.

- [X] T001 [P] Inicializar a aplicação React, Vite e TypeScript em `frontend/package.json`, `frontend/index.html` e `frontend/src/main.tsx`.
- [X] T002 [P] Inicializar a aplicação Spring Boot e Maven Wrapper em `backend/pom.xml`, `backend/mvnw`, `backend/mvnw.cmd` e `backend/src/main/java/com/oraculum/backend/BackendApplication.java`.
- [X] T003 [P] Criar a imagem de desenvolvimento do frontend em `frontend/Dockerfile`.
- [X] T004 [P] Criar a imagem de desenvolvimento do backend em `backend/Dockerfile`.

## Phase 2: Foundational

**Objetivo**: Preparar a orquestração e a conectividade local necessárias a todas as histórias.

- [X] T005 Criar `compose.yaml` com serviços separados para frontend, backend e PostgreSQL, rede interna, portas locais e volume nomeado para os dados do banco.
- [X] T006 Configurar a conexão local do backend com PostgreSQL em `backend/src/main/resources/application.properties` e `compose.yaml`, usando somente configuração de desenvolvimento.

**Checkpoint**: Os três serviços podem ser iniciados juntos e o backend consegue alcançar o banco.

## Phase 3: User Story 1 - Iniciar o ambiente local (Priority: P1) - MVP

**Objetivo**: Iniciar os serviços necessários com um único comando após a preparação dos pré-requisitos.

**Teste independente**: Em Windows 11 com pré-requisitos instalados, seguir o comando documentado e confirmar que frontend, backend e PostgreSQL iniciam; encerrar normalmente e confirmar que o volume de dados permanece.

- [X] T007 [US1] Configurar em `compose.yaml`, `frontend/Dockerfile` e `backend/Dockerfile` os comandos de desenvolvimento, dependências de inicialização e mounts de código necessários para subir os três serviços juntos.
- [X] T008 [US1] Documentar o comando único de inicialização, endereços locais e parada normal em `docs/local-development.md`.

**Checkpoint**: Uma pessoa consegue iniciar e parar o ambiente local seguindo um comando documentado, sem remover os dados persistidos.

## Phase 4: User Story 2 - Verificar a disponibilidade do backend e do banco (Priority: P1)

**Objetivo**: Informar saúde somente quando backend, PostgreSQL e conexão entre ambos estiverem disponíveis.

**Teste independente**: Consultar o endpoint com o backend e o banco disponíveis; tornar o banco indisponível e confirmar que a resposta deixa de indicar saúde. Confirmar também que detalhes de conexão não são expostos.

- [X] T009 [US2] Adicionar Spring Boot Actuator e configurar a exposição segura do health check em `backend/pom.xml` e `backend/src/main/resources/application.properties`.

**Checkpoint**: O endpoint distingue estado saudável de indisponibilidade do banco sem incluir o frontend no cálculo.

## Phase 5: User Story 3 - Verificar a comunicação entre frontend e backend (Priority: P1)

**Objetivo**: Consumir e apresentar no frontend o estado retornado pela API.

**Teste independente**: Abrir o frontend com a API disponível e verificar o estado exibido; tornar a API inacessível e confirmar que a interface não indica sucesso.

- [X] T010 [P] [US3] Configurar o proxy local da API no Vite em `frontend/vite.config.ts`.
- [X] T011 [P] [US3] Criar o cliente de consulta do health check em `frontend/src/services/health.ts`.
- [X] T012 [US3] Apresentar estados saudável, não saudável e API não consultável em `frontend/src/App.tsx` usando o cliente de `frontend/src/services/health.ts`.

**Checkpoint**: O frontend apenas apresenta a resposta da API e não calcula a saúde do backend.

## Phase 6: User Story 4 - Preparar o ambiente sem conhecimento prévio do projeto (Priority: P1)

**Objetivo**: Permitir onboarding e reprodução do ambiente usando apenas instruções do repositório.

**Teste independente**: Uma segunda pessoa desenvolvedora parte de um checkout limpo, prepara a máquina usando as referências documentadas, inicia, valida e encerra o ambiente sem orientação externa ao repositório.

- [X] T013 [US4] Documentar Windows suportado, pré-requisitos, versões mínimas e referências oficiais de instalação em `docs/local-development.md`.
- [X] T014 [US4] Completar o runbook com preparação, inicialização, validação, parada, preservação/reset de dados e troubleshooting básico em `docs/local-development.md`.
- [X] T015 [US4] Adicionar no `README.md` um link para o runbook de desenvolvimento local em `docs/local-development.md`.
- [X] T016 [US4] Validar o onboarding a partir de um checkout limpo com uma segunda pessoa desenvolvedora e registrar os ajustes necessários em `docs/local-development.md`. Validação concluída em 2026-12-05: frontend, backend e PostgreSQL iniciados localmente no Docker Compose; health e comunicação confirmados, incluindo indisponibilidade do banco com recuperação.

**Checkpoint**: Uma pessoa nova consegue reproduzir os mesmos resultados de disponibilidade e comunicação seguindo somente as instruções do repositório.

## Phase 7: Polish & Cross-Cutting Concerns

**Objetivo**: Conferir consistência do ambiente local e aderência ao escopo.

- [X] T017 Revisar `compose.yaml`, `backend/src/main/resources/application.properties` e `docs/local-development.md` para confirmar que há somente os três serviços previstos, nenhuma credencial de produção e nenhuma instrução fora do escopo da Feature 001.

## Dependências e Ordem de Execução

### Dependências entre fases

- **Setup (Phase 1)**: T001 e T002 podem começar em paralelo; T003 depende de T001 e T004 depende de T002.
- **Foundational (Phase 2)**: T005 depende de T003 e T004; T006 depende de T005.
- **US1 (Phase 3)**: depende da fundação T005-T006.
- **US2 (Phase 4)**: depende de T006 e do backend inicializado em T002.
- **US3 (Phase 5)**: depende do contrato de health check concluído em US2; T010 e T011 podem ser feitos em paralelo, T012 depende de ambos.
- **US4 (Phase 6)**: depende dos comandos e comportamentos definidos em US1-US3 para documentar e validar o fluxo completo; T013 precede T014, e T015 depende do caminho do runbook estar definido.
- **Polish (Phase 7)**: depende de US1-US4.

### Dependências entre User Stories

- **US1 (P1)**: pode ser validada após Setup e Foundational; não depende de outras histórias.
- **US2 (P1)**: depende do backend e do banco disponibilizados pela fundação; é verificável sem o frontend.
- **US3 (P1)**: depende do endpoint e do contrato de saúde de US2.
- **US4 (P1)**: documenta e reproduz o fluxo completo, portanto depende dos comportamentos de US1-US3.

### Oportunidades de paralelismo

- T001 e T002 podem ser executadas em paralelo por atuarem em projetos distintos.
- Após T001 e T002, T003 e T004 podem ser executadas em paralelo.
- Em US3, T010 e T011 podem ser executadas em paralelo; T012 integra os resultados.

## Estratégia Incremental

1. Concluir Setup e Foundational para obter os três serviços orquestrados localmente.
2. Entregar US1 como MVP: um comando documentado inicia e permite parar o ambiente sem apagar os dados locais.
3. Entregar US2 e validar o estado do backend e da conexão com PostgreSQL.
4. Entregar US3 e validar a apresentação do estado da API no frontend.
5. Entregar US4 para onboarding, troubleshooting e reprodução por uma segunda pessoa desenvolvedora.
6. Executar Polish após as quatro histórias.

## Notas

- Não foram criadas tarefas de testes automatizados porque a spec não as solicita explicitamente.
- Esta lista define trabalho futuro; não implementa os arquivos descritos.