# Tasks: Catalog & Store Management

**Input**: Documentos em `specs/019-catalog-store-management/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md)

**Organization**: Tarefas por user story, divididas em backend, frontend e validação. Contratos, regras e decisões técnicas ficam na Spec e no Solutions; as tarefas só os referenciam.

**Bloqueio**: liberadas depois do merge da spec na `develop`. A implementação acontece em `feat/019-catalog-store-management`, com um commit por task citando o ID.

## Phase 1: User Story 2 - Categoria da lista padronizada (Priority: P1)

**Goal**: Categoria só da lista de 13, com as categorias antigas convertidas.

**Independent Test**: conforme a US2 da [Spec](spec.md).

- [ ] T001 [US2] **Backend das categorias** (Plan, etapa 1):
  - códigos no `ProductService` e recusa de categoria fora da lista na criação pelo catálogo e em `newProducts` da compra ([Solutions, Categoria](solutions.md#categoria-código-estável-e-rótulo-na-tela));
  - conversão e `ck_product_category` no `schema.sql` ([Solutions, Conversão](solutions.md#conversão-das-categorias-que-já-existem-grill-q2-k2));
  - ajuste dos testes existentes que usam categoria livre.

  Testes de integração:
  - categoria fora da lista recusada nos dois caminhos;
  - a restrição do banco recusa um valor fora da lista;
  - a conversão, executada duas vezes sobre textos antigos em inglês, em português, com maiúsculas e acentos e desconhecidos.

  Suíte completa do backend verde.
- [ ] T002 [US2] **Frontend das categorias** (Plan, etapa 2):
  - constante de códigos e rótulos;
  - `select` em "Product category" (catálogo) e "New product category" (revisão do cupom);
  - rótulo em todas as telas que mostram a categoria ([Solutions, Interface](solutions.md#interface));
  - ajuste dos mocks Playwright existentes para códigos.
- [ ] T003 [US2] **Validação da US2**: Playwright com viewport de 360 px e mocks:
  - só as 13 categorias disponíveis no catálogo e na revisão do cupom;
  - o código enviado na criação;
  - o rótulo exibido no catálogo, na lista de compras e na despensa.

  Suíte Playwright completa verde.

## Phase 2: User Stories 1 e 3 - Corrigir um produto e um mercado (Priority: P1)

**Goal**: Editar nome, categoria e unidade do produto e o nome do mercado.

**Independent Test**: conforme a US1 e a US3 da [Spec](spec.md).

- [ ] T004 [US1, US3] **Backend da edição** (Plan, etapa 3):
  - `PUT` de produto e de mercado conforme o [Contrato da API](solutions.md#contrato-da-api), com a recusa de unidade com despensa ([Solutions, Edição](solutions.md#edição)) e a transação com `FOR UPDATE` ([Solutions, Transações](solutions.md#transações-e-concorrência-k3));
  - rotas `/**` no `SecurityConfig`.

  Testes de integração:
  - edição com validação e nomes repetidos;
  - categoria fora da lista;
  - `UNIT_IN_USE` com despensa;
  - troca de unidade permitida com compra e lista, com o item da compra mantendo a própria unidade;
  - nome novo nas leituras de compras, histórico de mercado, despensa e lista;
  - `404` uniforme para inexistente, de outra família e `{id}` inválido;
  - corpo ou query inválidos com `400`;
  - sem sessão com `403`.
- [ ] T005 [US1, US3] **Frontend da edição** (Plan, etapa 4):
  - "Edit", "Save" e "Cancel" no catálogo e na lista de mercados;
  - recusa com motivo, `404` e resultado desconhecido com recarga da lista ([Solutions, Interface](solutions.md#interface));
  - `onProductsChange` depois de salvar.
- [ ] T006 [US1, US3] **Validação da edição**: Playwright com viewport de 360 px e mocks:
  - editar e cancelar produto e mercado;
  - validação de nome;
  - recusa de unidade com despensa;
  - item que sumiu;
  - resultado desconhecido sem repetir a gravação;
  - sem rolagem horizontal.

## Phase 3: User Story 4 - Excluir produtos e mercados (Priority: P2)

**Goal**: Excluir o que não está em uso e explicar por que o resto não pode ser excluído.

**Independent Test**: conforme a US4 da [Spec](spec.md).

- [ ] T007 [US4] **Backend da exclusão** (Plan, etapa 5): `DELETE` de produto e de mercado conforme o [Contrato da API](solutions.md#contrato-da-api) e a [Exclusão](solutions.md#exclusão-grill-q3).

  Testes de integração:
  - exclusão sem uso, com a associação do cupom removida;
  - `IN_USE` com `usage` correto para compra, despensa e lista, isoladas e combinadas;
  - mercado em uso;
  - `DELETE` repetido com `404`;
  - outra família com `404`;
  - exclusão e entrada de despensa concorrentes (duas threads com barreira), sem referência solta.
- [ ] T008 [US4] **Frontend e validação da exclusão** (Plan, etapa 6):
  - "Delete" com confirmação "Delete"/"Keep" no catálogo e na lista de mercados;
  - mensagem de uso montada de `usage` ([Solutions, Interface](solutions.md#interface)).

  Playwright com viewport de 360 px e mocks:
  - excluir com confirmação e desistir;
  - recusa por uso com a mensagem;
  - item que sumiu;
  - resultado desconhecido.
- [ ] T009 [US1, US3, US4] **Validação com backend real**: Playwright com conta local:
  - editar um produto e um mercado e ver os novos valores na lista de compras, na despensa, nas compras e no histórico de mercado;
  - excluir produto e mercado em uso, recusado com a mensagem;
  - excluir um produto sem uso, que some das escolhas.

## Dependencies & Execution Order

- O merge da spec na `develop` libera T001.
- **Backend**: T001 → T004 → T007. Alteram os mesmos serviços, então são sequenciais.
- **Frontend**: T002 depende de T001. T005 depende de T002 e T004. T008 depende de T005 e T007.
- **Validação**: T003 depende de T002; T006 depende de T005; T009 depende de T008.

### Parallel Opportunities

- Depois de T001, T002 pode andar em paralelo a T004.
- As specs Playwright novas ficam em arquivos distintos (`frontend/tests/catalog-*.spec.ts`).

## Implementation Strategy

1. MVP: T001 a T006 (US2, US1 e US3, todas P1) entregam categorias padronizadas e correção de cadastro.
2. Depois a US4 (P2), exclusão.

## Critério de conclusão

A feature termina quando:

- todas as tarefas acima estão concluídas;
- todos os gates do handbook passam: Frontend Build, ESLint, auditoria de dependências, Backend Build, Checkstyle, Spotless, Unit Tests, Integration Tests e Playwright;
- o PR para a `develop` segue o template do handbook, com os resultados reais e os screenshots de celular, e foi revisado por um revisor independente.
