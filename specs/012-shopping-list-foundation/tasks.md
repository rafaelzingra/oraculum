# Tasks: Shopping List Foundation

**Input**: [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md) e [plan.md](plan.md).

**Prerequisites**: Aprovação e merge dos documentos da feature; criação de `feat/012-shopping-list-foundation` a partir de `develop` atualizado.

**Organization**: Tarefas agrupadas por User Story, com testes automatizados conforme os quality gates do projeto.

**Path conventions**: Caminhos relativos à raiz do repositório. Testes Java usam as tags `unit` ou `integration` dos perfis Maven existentes.

## Phase 1: Setup

Não são necessárias novas dependências, ferramentas ou infraestrutura. O projeto já possui backend, frontend, PostgreSQL, perfis de teste e configuração Playwright.

## Phase 2: Foundational — Esquema e Segurança

**Purpose**: Disponibilizar o modelo compartilhado, persistência e autorização que bloqueiam as três histórias.

- [X] T001 [P] Criar `ShoppingListItem` e `ShoppingListStatus` em `backend/src/main/java/com/oraculum/backend/shoppinglist/ShoppingListItem.java` e `backend/src/main/java/com/oraculum/backend/shoppinglist/ShoppingListStatus.java`.
- [X] T002 [P] Adicionar ao esquema idempotente a tabela dos itens, status restrito e unicidade por família/produto; reforçar que família do item e do produto correspondem em `backend/src/main/resources/schema.sql`.
- [X] T003 Criar teste de integração de banco novo, reinicialização idempotente, preservação de dados, chaves e unicidade em `backend/src/test/java/com/oraculum/backend/shoppinglist/ShoppingListSchemaIntegrationTest.java`.
- [X] T004 Implementar operações iniciais de consulta e inclusão com escopo de família em `backend/src/main/java/com/oraculum/backend/shoppinglist/ShoppingListRepository.java`.
- [X] T005 [P] Proteger `/families/me/shopping-list` e suas rotas filhas na allowlist existente em `backend/src/main/java/com/oraculum/backend/auth/SecurityConfig.java`.

**Checkpoint**: A aplicação possui persistência isolada por família e as rotas da lista exigem autenticação.

## Phase 3: User Story 1 — Adicionar itens necessários à lista (P1, MVP)

**Goal**: Permitir selecionar um produto do catálogo da própria família, adicioná-lo como necessário e consultar a lista atualizada.

**Independent Test**: Com conta autenticada e catálogo familiar preenchido, adicionar um produto, consultar a lista e confirmar o item necessário; verificar cancelamento, duplicidade e rejeição de produto alheio.

- [X] T006 [US1] Implementar resolução da família autenticada, validação do produto e inclusão transacional idempotente em `backend/src/main/java/com/oraculum/backend/shoppinglist/ShoppingListService.java` e `backend/src/main/java/com/oraculum/backend/shoppinglist/ShoppingListRepository.java`.
- [X] T007 [US1] Implementar `GET` e `POST` da lista com contratos estritos, erros reconhecíveis e respostas confirmadas em `backend/src/main/java/com/oraculum/backend/shoppinglist/ShoppingListController.java` e `backend/src/main/java/com/oraculum/backend/shoppinglist/ShoppingListDtos.java`.
- [X] T008 [US1] Implementar tipos e chamadas para consultar e adicionar itens em `frontend/src/types/shoppingList.ts` e `frontend/src/services/shoppingList.ts`, reutilizando o serviço de produtos e o tratamento de mutações existentes.
- [X] T009 [US1] Criar interface para selecionar produtos do catálogo, adicionar/cancelar e mostrar o resultado em `frontend/src/components/ShoppingList.tsx`; integrar o componente em `frontend/src/App.tsx`.
- [X] T010 [P] [US1] Criar testes unitários de resolução familiar, produto inválido/alheio, duplicidade e persistência de status inicial em `backend/src/test/java/com/oraculum/backend/shoppinglist/ShoppingListCreateServiceTest.java`.
- [X] T011 [P] [US1] Criar testes de integração do `POST` e consulta subsequente, incluindo autenticação, ausência de família, isolamento, corpo inválido, produto alheio e duplicidade em `backend/src/test/java/com/oraculum/backend/shoppinglist/ShoppingListCreateIntegrationTest.java`.
- [X] T012 [P] [US1] Criar cenários Playwright de seleção, inclusão, cancelamento, duplicidade e resultado desconhecido sem repetição automática em `frontend/tests/shopping-list-create.spec.ts`.

**Checkpoint**: A inclusão é funcional e a pessoa usuária consegue consultar o item adicionado sem acessar produtos de outra família.

## Phase 4: User Story 2 — Controlar status e remover itens (P1)

**Goal**: Permitir alternar entre necessário e concluído e remover itens sem registrar compra ou alterar catálogo/despensa.

**Independent Test**: Criar um item, alternar seu status em ambas as direções, remover itens necessários e concluídos e confirmar por nova consulta que nenhum produto ou dado de despensa foi alterado.

- [X] T013 [US2] Implementar alteração transacional de status e remoção, sempre limitadas à família autenticada, em `backend/src/main/java/com/oraculum/backend/shoppinglist/ShoppingListService.java` e `backend/src/main/java/com/oraculum/backend/shoppinglist/ShoppingListRepository.java`.
- [X] T014 [US2] Implementar `PATCH` de status e `DELETE` de item, rejeitando entradas inválidas e mantendo respostas indistintas para itens inexistentes ou de outra família, em `backend/src/main/java/com/oraculum/backend/shoppinglist/ShoppingListController.java` e `backend/src/main/java/com/oraculum/backend/shoppinglist/ShoppingListDtos.java`.
- [X] T015 [US2] Adicionar chamadas de alteração/remoção e controles correspondentes por identidade do item em `frontend/src/services/shoppingList.ts` e `frontend/src/components/ShoppingList.tsx`; preservar estados confirmados e desconhecidos sem repetir mutações.
- [X] T016 [P] [US2] Criar testes unitários de transições permitidas, família e resultados de alteração/remoção em `backend/src/test/java/com/oraculum/backend/shoppinglist/ShoppingListStatusServiceTest.java`.
- [X] T017 [P] [US2] Criar testes de integração para transições nos dois sentidos, remoção, item alheio, autenticação e concorrência sem duplicar produto em `backend/src/test/java/com/oraculum/backend/shoppinglist/ShoppingListMutationIntegrationTest.java`.
- [X] T018 [P] [US2] Criar cenários Playwright de alternância, remoção, rejeição e recuperação após resultado desconhecido em `frontend/tests/shopping-list-status.spec.ts`.

**Checkpoint**: O status atualiza o mesmo item; remover ou concluir nunca cria compra nem altera o catálogo ou a despensa.

## Phase 5: User Story 3 — Consultar a lista da família (P1)

**Goal**: Apresentar os itens necessários e concluídos, distinguindo lista vazia, falha de consulta e família ausente.

**Independent Test**: Consultar listas com itens necessários/concluídos, lista vazia e falha simulada; confirmar isolamento entre duas famílias e ausência de dados quando não autenticado.

- [X] T019 [US3] Completar os estados de carregamento, vazio, família ausente e erro de consulta, apresentando separadamente itens necessários e concluídos em `frontend/src/components/ShoppingList.tsx`.
- [X] T020 [US3] Criar testes de integração do `GET` para lista vazia, itens e status, isolamento entre famílias, autenticação e família ausente em `backend/src/test/java/com/oraculum/backend/shoppinglist/ShoppingListListIntegrationTest.java`.
- [X] T021 [P] [US3] Criar cenários Playwright para lista vazia versus falha, apresentação dos dois status, autenticação expirada e isolamento visual em `frontend/tests/shopping-list-list.spec.ts`.

**Checkpoint**: A consulta representa o estado persistido da família sem converter falhas em lista vazia.

## Phase 6: Polish e Validação

- [X] T022 Executar os gates definidos em `specs/012-shopping-list-foundation/plan.md` usando `backend/pom.xml` e `frontend/package.json`; registrar resultados em `specs/012-shopping-list-foundation/tasks.md` sem aguardar CI remota.
- [X] T023 Executar a validação integrada descrita em `specs/012-shopping-list-foundation/plan.md` com serviços e banco isolados; registrar resultados em `specs/012-shopping-list-foundation/tasks.md`.

## Validation Results

- **Backend build and unit tests**: passed; 17 unit tests and 1 classification test.
- **Backend integration tests**: passed; 39 tests and 1 classification test against PostgreSQL.
- **Frontend build**: passed.
- **Oxlint**: passed with 0 warnings and 0 errors.
- **ESLint**: passed.
- **Playwright**: passed; all 50 scenarios.
- **Checkstyle**: passed with 0 violations.
- **Spotless**: `apply` and `check` passed.
- **Patch whitespace**: `git diff --check` passed.
- **Dependabot vulnerability alerts**: enabled; 0 open alerts. Automated security fixes are disabled.
- **Branch protection**: the GitHub API denied access to protection details (HTTP 403 on this repository plan); no remote CI was awaited.

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: Nenhuma alteração de dependência ou infraestrutura é necessária.
- **Foundational (Phase 2)**: Bloqueia todas as User Stories; T003 depende de T002 e T004 depende de T001 e T002.
- **User Stories (Phase 3+)**: US1 depende da fundação; US2 depende de US1 para operar itens existentes; US3 depende de US1 e US2 porque a interface compartilhada apresenta os dois status.
- **Polish (Phase 6)**: Depende das três histórias concluídas.

### User Story Dependencies

- **US1 (P1)**: Pode começar após Phase 2; não depende de outra história e entrega o MVP.
- **US2 (P1)**: Depende de US1 para criação e apresentação de itens; adiciona transições e remoção.
- **US3 (P1)**: Reutiliza a consulta criada na US1 e a apresentação dos status da US2; completa os estados vazios, falhas e isolamento da visualização.

### Within Each User Story

- Concluir as operações correspondentes de backend e frontend antes da validação da história.
- Testes unitários, de integração e Playwright são entregas da história; não há requisito de ordem entre sua criação e a implementação.
- Alterações nos arquivos compartilhados `ShoppingListService.java`, `ShoppingListRepository.java`, `ShoppingListController.java`, `ShoppingListDtos.java`, `shoppingList.ts` e `ShoppingList.tsx` devem ser coordenadas para evitar conflitos.

### Parallel Opportunities

- **Phase 2**: T001, T002 e T005 podem ocorrer em paralelo; T003 aguarda T002; T004 aguarda T001 e T002.
- **US1**: T010, T011 e T012 podem ser trabalhadas em paralelo após a implementação principal T006-T009, pois usam arquivos distintos.
- **US2**: T016, T017 e T018 podem ser trabalhadas em paralelo após T013-T015, pois usam arquivos distintos.
- **US3**: T020 e T021 podem ocorrer em paralelo após T019.
- **Entre histórias**: não paralelizar US2 e US3 nos arquivos compartilhados da interface.

## Parallel Examples

### User Story 1

```text
T010 ShoppingListCreateServiceTest.java
T011 ShoppingListCreateIntegrationTest.java
T012 shopping-list-create.spec.ts
```

### User Story 2

```text
T016 ShoppingListStatusServiceTest.java
T017 ShoppingListMutationIntegrationTest.java
T018 shopping-list-status.spec.ts
```

### User Story 3

```text
T020 ShoppingListListIntegrationTest.java
T021 shopping-list-list.spec.ts
```

## Implementation Strategy

### MVP

1. Concluir a fundação de esquema, modelo, persistência e autorização.
2. Implementar a US1 para incluir produto do catálogo e consultar a lista.
3. Validar o fluxo da US1 isoladamente antes de avançar.

### Entrega Incremental

1. Fundação → dados e rotas protegidos.
2. US1 → inclusão e consulta mínima disponíveis como MVP.
3. US2 → estados e remoção integrados à lista.
4. US3 → experiência completa de consulta e estados vazios/erro.
5. Executar regressão, quality gates e validação integrada antes do PR de implementação.

## Notes

- `[P]` indica tarefas em arquivos diferentes e sem dependência de tarefas incompletas.
- `[US1]`, `[US2]` e `[US3]` rastreiam as histórias da Spec.
- A implementação foi realizada após aprovação/merge da documentação e criação da branch `feat/*`.
- Não adicionar múltiplas listas, quantidade, compra, mercado, preço, histórico ou integração com despensa.
