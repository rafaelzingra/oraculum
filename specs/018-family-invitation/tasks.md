# Tasks: Family Invitation

**Input**: Documentos em `specs/018-family-invitation/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md)

**Organization**: Tarefas por user story, divididas em backend, frontend e validação. Contratos, regras e decisões técnicas ficam na Spec e no Solutions; as tarefas só os referenciam.

**Bloqueio**: liberadas depois do merge da spec na `develop`. A implementação acontece em `feat/018-family-invitation`, com um commit por task citando o ID.

## Phase 1: User Story 1 - Gerar um convite (Priority: P1)

**Goal**: Gerar o link, ver o convite ativo e quem tem acesso, com o limite de 2 usuários.

**Independent Test**: conforme a US1 da [Spec](spec.md).

- [ ] T001 [US1] **Backend da US1** (Plan, etapa 1):
  - tabela `family_invitation` e índice parcial ([Solutions, Persistência](solutions.md#persistência));
  - geração, consulta do convite ativo e lista de usuários, conforme o [Contrato da API](solutions.md#contrato-da-api), com a transação de geração ([Solutions, Transações](solutions.md#transações-e-concorrência-k3));
  - rotas autenticadas no `SecurityConfig`.

  Testes de integração: geração com invalidação do anterior, índice parcial rejeitando dois ativos, `FAMILY_FULL` com 2 usuários, `FAMILY_NOT_FOUND` sem família, lista de usuários só da própria família, token fora do banco (só o hash) e corpo ou query inválidos com `400`.
- [ ] T002 [US1] **Frontend da US1** (Plan, etapa 4): painel "People with access" e painel de convite na `FamilyPage` ([Solutions, Interface](solutions.md#interface)). Inclui gerar, mostrar o link com "Copy link" e compartilhamento nativo quando houver, estado ativo depois de recarregar e limite atingido, com estados de carregamento e erro distintos (Spec, Interface).
- [ ] T003 [US1] **Validação da US1**: Playwright com viewport de 360 px e mocks:
  - gerar e copiar o link;
  - estado ativo depois de recarregar;
  - limite de 2 sem a ação de convidar;
  - erro ao gerar e erro da lista de acesso, sem aparecer como vazio.

## Phase 2: User Story 2 - Aceitar o convite e ver os mesmos dados (Priority: P1)

**Goal**: Abrir o link, entrar com Google, confirmar e passar a ver os dados da família.

**Independent Test**: conforme a US2 da [Spec](spec.md).

- [ ] T004 [US2] **Backend da US2** (Plan, etapa 2): `lookup` público e `accept`, conforme o [Contrato da API](solutions.md#contrato-da-api) e a sequência de travas do [Solutions](solutions.md#transações-e-concorrência-k3).

  Testes de integração:
  - aceitação concorrente do mesmo convite, com duas transações reais (só uma entra);
  - mesma pessoa aceitando dois convites;
  - convite gerado com 1 usuário e aceito com 2 (`FAMILY_FULL`);
  - pessoa já com família (`ALREADY_IN_FAMILY`), sem consumir o convite;
  - expirado, usado, invalidado, inexistente e formato inválido com a mesma resposta, sem o nome da família;
  - `lookup` sem sessão;
  - nenhum Membro criado (SC-005);
  - o segundo usuário lê e altera dados de cada área da família (SC-002).
- [ ] T005 [US2] **Frontend da US2** (Plan, etapa 5) ([Solutions, Link e roteamento](solutions.md#link-e-roteamento-no-frontend), [Google Login](solutions.md#google-login-sem-perder-o-convite-k4) e [Interface](solutions.md#interface)):
  - captura do `#invite=`, convite pendente no `sessionStorage` e remoção do token do endereço;
  - tela do convite antes da tela de login e da família, com os casos sem sessão, com família e sem família;
  - "Sign in with Google" pelo fluxo da 005 e retorno à tela do convite;
  - aceitação com o resultado no padrão de `mutation.ts`, incluindo a recuperação de falha de rede;
  - orientação para abrir no navegador quando o login falhar (Solutions, Riscos Técnicos), se confirmada na revisão.
- [ ] T006 [US2] **Validação da US2**:
  - Playwright com viewport de 360 px e mocks, cobrindo:
    - convite pendente sobrevivendo ao retorno do login;
    - confirmar e desistir;
    - convite inválido;
    - pessoa que já tem família;
    - família cheia;
    - recuperação da falha de rede sem vínculo duplicado.
  - uma spec com backend real e dois usuários com conta local (Grill Q7): A gera o link, B aceita e vê os dados de A, um item criado por B aparece para A, e os dois veem os dois emails em "People with access".
  - Validação manual do Rafael com Google real no celular, incluindo abrir o link pelo WhatsApp. Não é critério de conclusão da task (Grill, Insumos externos).

## Phase 3: User Story 3 - Invalidar um convite (Priority: P2)

**Goal**: Invalidar o convite ativo ou trocá-lo por um novo.

**Independent Test**: conforme a US3 da [Spec](spec.md).

- [ ] T007 [US3] **Backend da US3** (Plan, etapa 3): `DELETE` do convite ativo, idempotente, conforme o [Contrato da API](solutions.md#contrato-da-api). Testes de integração: o convite invalidado passa a responder `INVITATION_INVALID`, `DELETE` sem convite ativo responde `204` e outra família não afeta o convite.
- [ ] T008 [US3] **Frontend e validação da US3**: "Invalidate" e "Generate new link" no painel de convite (Plan, etapa 4). Playwright: invalidar remove o convite da tela, e gerar um novo substitui o anterior.

## Dependencies & Execution Order

- O merge da spec na `develop` libera T001.
- **Backend**: T001 → T004 → T007. Todas alteram o mesmo serviço do convite, então são sequenciais.
- **Frontend**: T002 depende de T001. T005 depende de T004. T008 depende de T002 e T007.
- **Validação**: T003 depende de T001 e T002; T006 depende de T004 e T005; T008 já inclui a validação da US3.

### Parallel Opportunities

- Depois de T001, T002 pode andar em paralelo a T004.
- As specs Playwright de US diferentes ficam em arquivos distintos (`frontend/tests/family-invitation*.spec.ts`).

## Implementation Strategy

1. MVP: T001 a T006 (US1 e US2, ambas P1) entregam o convite e o acesso compartilhado.
2. Depois a US3 (P2), que reduz o risco de um link enviado por engano.

## Critério de conclusão

A feature termina quando todas as tarefas acima estão concluídas, todos os gates do handbook (Frontend Build, ESLint, auditoria de dependências, Backend Build, Checkstyle, Spotless, Unit Tests, Integration Tests, Playwright) passam e o PR para a `develop` segue o template do handbook com os resultados reais, revisado por um revisor independente.
