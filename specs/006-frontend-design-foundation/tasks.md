---
description: "Tarefas de implementação da Feature 006 - Frontend Design Foundation"
---

# Tasks: Frontend Design Foundation

**Input**: Documentos de design em `/specs/006-frontend-design-foundation/`

**Pré-requisitos**: `plan.md`, `spec.md`, `grill.md` e `solutions.md`.

**Testes automatizados**: A partir da Feature 004, testes são obrigatórios. Esta lista inclui cenários Playwright para os fluxos críticos e validação responsiva e por teclado.

**Organização**: Tarefas agrupadas por User Story para permitir implementação e validação incremental.

## Formato

`- [ ] [ID] [P?] [Story?] Descrição com caminho de arquivo`

- **[P]**: tarefa pode executar em paralelo com outra tarefa marcada [P], pois altera arquivos distintos e não depende de tarefa incompleta.
- **[Story]**: tarefa pertence a uma User Story da Feature 006.
- Tarefas de setup, fundação e testes compartilhados não recebem rótulo de história.

## Phase 1: Setup

**Objetivo**: Preparar a estrutura mínima do frontend para os layouts e componentes reutilizáveis.

- [X] T001 Criar a estrutura mínima de fundação em `frontend/src/layout/`, `frontend/src/components/` e `frontend/src/styles/`.
- [X] T002 [P] Revisar `frontend/package.json` e confirmar React, TypeScript, Vite e Playwright necessários para esta feature.
- [X] T003 [P] Preparar cenários visuais Playwright existentes em `frontend/playwright.config.ts` e `frontend/tests/`.

## Phase 2: Foundational

**Objetivo**: Estabelecer tokens, estilos globais e componentes genéricos bloqueantes para todas as histórias.

- [X] T004 Criar tokens visuais globais de cor, tipografia, espaçamento e estados em `frontend/src/styles/`.
- [X] T005 [P] Criar estilos globais e resets compatíveis com a identidade visual dos mocks em `frontend/src/index.css`.
- [X] T006 [P] Criar componente reutilizável de botão em `frontend/src/components/`.
- [X] T007 [P] Criar componente reutilizável de campo com rótulo em `frontend/src/components/`.
- [X] T008 [P] Criar componentes reutilizáveis de painel ou cartão em `frontend/src/components/`.
- [X] T009 [P] Criar componente reutilizável de mensagem de estado em `frontend/src/components/`.
- [X] T010 [P] Criar componente reutilizável de estado vazio em `frontend/src/components/`.
- [X] T011 [P] Criar componentes reutilizáveis de lista e item de lista em `frontend/src/components/`.
- [X] T012 [P] Criar componente reutilizável de controle binário em `frontend/src/components/`.
- [X] T013 Criar Layout Público em `frontend/src/layout/`.
- [X] T014 Criar Layout de Aplicação em `frontend/src/layout/`.
- [X] T015 Criar navegação responsiva reutilizável em `frontend/src/layout/`.
- [X] T016 Criar cabeçalho reutilizável em `frontend/src/layout/`.

**Checkpoint**: Tokens, componentes genéricos e layouts base estão prontos para todas as histórias.

## Phase 3: User Story 1 - Navegar por uma interface consistente (Priority: P1) - MVP

**Objetivo**: Organizar Authentication, Family e Family Members em layouts públicos e autenticados visualmente consistentes.

**Teste independente**: Abrir login e registro no Layout Público e os fluxos autenticados no Layout de Aplicação, confirmando hierarquia visual consistente e que destinos futuros aparecem apenas como itens indisponíveis.

- [X] T017 [P] [US1] Criar cenários Playwright para Layout Público em `frontend/tests/`.
- [X] T018 [P] [US1] Criar cenários Playwright para Layout de Aplicação em `frontend/tests/`.
- [X] T019 [US1] Integrar autenticação local e Google ao Layout Público em `frontend/src/App.tsx`.
- [X] T020 [US1] Integrar família e membros ao Layout de Aplicação em `frontend/src/App.tsx`.
- [X] T021 [P] [US1] Aplicar hierarquia visual de cabeçalho, painel e estado em `frontend/src/App.css`.
- [X] T022 [US1] Confirmar que somente destinos implementados são navegáveis em `frontend/src/layout/`.
- [X] T023 [US1] Confirmar que módulos futuros não criam rotas, páginas ou fluxos funcionais no frontend.

**Checkpoint**: Layout Público e Layout de Aplicação estão ativos; destinos futuros não criam rotas ou fluxos.

## Phase 4: User Story 2 - Utilizar componentes visuais reutilizáveis (Priority: P1)

**Objetivo**: Fazer autenticação, família e membros utilizarem os componentes visuais genéricos da fundação.

**Teste independente**: Percorrer Authentication, Family e Family Members e confirmar padrões comuns de ações, campos, painéis e mensagens.

- [X] T024 [P] [US2] Criar cenários Playwright para padrões de botões e campos em `frontend/tests/`.
- [X] T025 [P] [US2] Criar cenários Playwright para painel, mensagem e estado vazio em `frontend/tests/`.
- [X] T026 [US2] Reorganizar formulários de login e registro com componentes reutilizáveis em `frontend/src/App.tsx`.
- [X] T027 [US2] Reorganizar a criação e consulta de família com painel e mensagem reutilizáveis em `frontend/src/App.tsx`.
- [X] T028 [US2] Reorganizar a lista de membros com lista, item de lista e controle binário reutilizáveis em `frontend/src/App.tsx`.
- [X] T029 [US2] Reorganizar estados de sucesso, erro, carregamento e vazio com mensagem reutilizável em `frontend/src/App.tsx`.

**Checkpoint**: Authentication, Family e Family Members usam os padrões visuais compartilhados sem componentes específicos de módulos futuros.

## Phase 5: User Story 3 - Usar a aplicação em diferentes tamanhos de tela (Priority: P1)

**Objetivo**: Adaptar os layouts e componentes existentes para larguras móveis e amplas.

**Teste independente**: Executar os principais fluxos em largura móvel e ampla e confirmar que todas as ações permanecem acessíveis sem sobreposição.

- [X] T030 [P] [US3] Criar cenários Playwright para largura ampla em `frontend/tests/`.
- [X] T031 [P] [US3] Criar cenários Playwright para largura móvel em `frontend/tests/`.
- [X] T032 [US3] Adaptar Layout Público para uma coluna em larguras pequenas em `frontend/src/layout/`.
- [X] T033 [US3] Adaptar Layout de Aplicação para sidebar persistente em larguras grandes em `frontend/src/layout/`.
- [X] T034 [US3] Implementar drawer colapsável com acesso às ações existentes em larguras pequenas em `frontend/src/layout/`.
- [X] T035 [US3] Adaptar formulários, listas e ações a larguras móveis em `frontend/src/App.css`.
- [X] T036 [US3] Garantir quebra segura de conteúdo longo em nomes, email e mensagens em `frontend/src/App.css`.

**Checkpoint**: Os fluxos existentes permanecem utilizáveis em desktop e mobile.

## Phase 6: User Story 4 - Utilizar a interface por teclado e recursos de leitura (Priority: P2)

**Objetivo**: Garantir foco, rótulos e comunicação assistiva nos componentes da fundação.

**Teste independente**: Percorrer login, registro, família e membros apenas por teclado e confirmar foco visível e estados identificáveis.

- [X] T037 [P] [US4] Criar cenários Playwright de navegação por teclado em `frontend/tests/`.
- [X] T038 [P] [US4] Criar cenários Playwright de rótulos e mensagens dinâmicas em `frontend/tests/`.
- [X] T039 [US4] Garantir foco visível e ordem compreensível em componentes reutilizáveis em `frontend/src/components/`.
- [X] T040 [US4] Associar rótulos a campos e nomes perceptíveis a ações em `frontend/src/App.tsx`.
- [X] T041 [US4] Tornar mensagens de sucesso, erro, vazio e carregamento anunciáveis ou identificáveis em `frontend/src/components/`.
- [X] T042 [US4] Garantir operação por teclado da navegação mobile em `frontend/src/layout/`.

**Checkpoint**: Os principais fluxos existentes são concluíveis por teclado e suas mensagens são identificáveis.

## Phase 7: Polish & Cross-Cutting Concerns

**Objetivo**: Consolidar consistência visual, validação e conformidade do frontend.

- [X] T043 [P] Revisar `frontend/src/App.css` e remover estilos obsoletos substituídos pela fundação.
- [X] T044 [P] Revisar nomes de classes e componentes para consistência e reutilização em `frontend/src/`.
- [X] T045 Atualizar Playwright para cobrir Layout Público, Layout de Aplicação, responsividade e teclado em `frontend/tests/`.
- [X] T046 Executar frontend build em `frontend/`.
- [X] T047 Executar lint frontend em `frontend/`.
- [X] T048 Executar cenários Playwright existentes e novos em `frontend/`.
- [ ] T049 Alinhar marca, sidebar, estados de navegação e item Configurações ao shell de referência em `frontend/src/layout/Layouts.tsx` e `frontend/src/App.css`.
- [ ] T050 Apresentar busca, notificações e identidade da sessão no cabeçalho, mantendo busca/notificações indisponíveis, acessíveis e sem chamadas de rede em `frontend/src/layout/Layouts.tsx`.
- [ ] T051 Ajustar tokens às amostras de cor da referência e alinhar painéis e indicadores de estado em `frontend/src/styles/tokens.css`, `frontend/src/components/Visual.tsx` e `frontend/src/App.css`.
- [ ] T052 Aplicar a composição visual de página e cartões somente aos fluxos existentes de autenticação, família e membros em `frontend/src/App.tsx` e `frontend/src/App.css`.
- [ ] T053 Atualizar cenários Playwright para shell, destinos indisponíveis, controles sem comportamento e larguras ampla/móvel em `frontend/tests/`.
- [ ] T054 Executar build, lint, Playwright e revisão visual de desktop/mobile, comparando com `specs/006-frontend-design-foundation/Designer.png`.

**Checkpoint**: Alinhamento visual concluído sem introduzir fluxos ou rotas de módulos futuros.

## Dependências e Ordem de Execução

### Dependências entre fases

- **Setup (Phase 1)**: prepara a estrutura e os cenários iniciais.
- **Foundational (Phase 2)**: depende do Setup e bloqueia todas as histórias.
- **User Stories (Phase 3+)**: dependem da fundação e podem ser implementadas em sequência de prioridade.
- **Polish (Phase 7)**: depende das histórias desejadas concluídas.

### Dependências entre User Stories

- **US1 (P1)**: depende da fundação e entrega os dois layouts principais.
- **US2 (P1)**: depende da fundação e integra os componentes aos layouts.
- **US3 (P1)**: depende dos layouts definidos por US1 e dos componentes definidos por US2.
- **US4 (P2)**: depende dos layouts e componentes existentes.

## Oportunidades de paralelismo

- T002-T003 podem ser executadas junto com T001.
- T005-T012 podem ser executadas em paralelo após T004 estabelecer os tokens.
- T017-T018 podem ser desenvolvidas em paralelo.
- T024-T025 podem ser desenvolvidas em paralelo.
- T030-T031 podem ser desenvolvidas em paralelo.
- T037-T038 podem ser desenvolvidas em paralelo.
- T043-T044 podem ser desenvolvidas em paralelo.

## Estratégia Incremental

1. Completar Setup e Fundação.
2. Entregar US1 como MVP com Layout Público e Layout de Aplicação.
3. Entregar US2 com componentes reutilizáveis nos três fluxos.
4. Entregar US3 com responsividade mobile e desktop.
5. Entregar US4 com foco, rótulos e estados assistivos.
6. Executar Playwright, build, lint e revisão visual final contra `Designer.png`.

## MVP sugerido

O MVP desta feature é a conclusão de Setup, Fundação e User Story 1. Esse incremento entrega os dois layouts principais, os fluxos existentes organizados visualmente e os rótulos da navegação futura sem ativar seus destinos.

## Notas

- **[P]** indica tarefas em arquivos diferentes sem dependência de outra tarefa incompleta.
- Esta lista define trabalho futuro; não implementa os arquivos descritos.
