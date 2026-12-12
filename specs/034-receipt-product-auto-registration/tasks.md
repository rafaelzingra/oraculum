# Tasks: Receipt Product Auto-Registration

**Input**: Documentos em `specs/034-receipt-product-auto-registration/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md)

**Organization**: Tarefas por user story. Regras, contratos e decisões técnicas ficam na Spec e no Solutions; as tarefas só os referenciam.

**Bloqueio**: liberadas depois do merge da spec na `develop`. A implementação acontece em `feat/034-receipt-product-auto-registration`, com um commit por task citando o ID.

## Phase 1: Fundação - Módulo de sugestões

**Goal**: Regras de Q1 a Q4 em funções puras, testadas sem navegador.

- [x] T001 [US1, US2] **Módulo de sugestões** (Plan, etapa 1): `frontend/src/services/receiptSuggestions.ts` com `suggestProductName`, `significantWords`, `similarProducts`, `suggestCategory` e o dicionário `categoryWords` ([Solutions, Módulo de sugestões](solutions.md#módulo-de-sugestões)). O módulo importa só `types/product.ts`.

  Unitários em `frontend/tests/receipt-suggestions.spec.ts`, sem `page`, com os casos do [Solutions, Validação](solutions.md#validação):
  - nome;
  - palavras;
  - parecidos;
  - categoria.

## Phase 2: User Story 1 - Itens novos vêm prontos para cadastro (Priority: P1)

**Goal**: Itens sem associação marcados, com nome, unidade e categoria sugeridos, confirmados numa só vez.

**Independent Test**: conforme a US1 da [Spec](spec.md).

- [x] T002 [US1] **Marcação automática** (Plan, etapa 2), no `ReceiptImport`:
  - grupos por descrição e produto automático por grupo em `startReview` ([Solutions, Estado da revisão](solutions.md#estado-da-revisão));
  - campos do produto novo no cartão da primeira linha do grupo e "Same new product as item N" nas outras, com o selo "Suggested category" ([Solutions, Interface](solutions.md#interface));
  - troca de unidade recalculando quantidade e preço pela `withProduct`;
  - validação dos produtos novos antes de confirmar;
  - resumo "N new products will be created.";
  - `suggestProductName` na criação manual de produto.

  Ajustar os testes da 017 em `receipt-import.spec.ts` que esperam itens sem produto, sem mudar o que verificam. Suíte Playwright completa verde.
- [x] T003 [US1] **Validação da US1**: Playwright com viewport de 360 px e mocks, em `frontend/tests/receipt-auto-registration.spec.ts`:
  - itens marcados com nome, unidade e categoria sugeridos;
  - categoria vazia e unidade sem equivalência impedindo a confirmação;
  - edição dos campos refletida no corpo enviado;
  - duas linhas com a mesma descrição com um único produto em `newProducts`;
  - nome cortado na última palavra inteira (US1-8);
  - SC-001: cupom todo no dicionário, com unidades equivalentes, confirmado só com o toque em confirmar;
  - cancelar sem gravar;
  - resultado desconhecido sem repetir o envio;
  - sem rolagem horizontal.

## Phase 3: User Story 2 - Usar um produto parecido (Priority: P1)

**Goal**: Mostrar até 3 parecidos e usar um deles no lugar de criar.

**Independent Test**: conforme a US2 da [Spec](spec.md).

- [ ] T004 [US2] **Parecidos na tela** (Plan, etapa 3):
  - "Similar products" com até 3 botões "Use <nome>", incluindo os produtos novos de outras linhas com "(new)" (Q5);
  - usar um parecido associa todas as linhas do grupo e desmarca o grupo;
  - categoria do produto automático vinda do parecido existente ([Solutions, Categoria sugerida](solutions.md#categoria-sugerida-grill-q1)).
- [ ] T005 [US2] **Validação da US2**: Playwright com viewport de 360 px e mocks:
  - parecidos ordenados e limitados a 3;
  - categoria sugerida a partir do parecido;
  - usar um parecido existente envia `productId` e nenhum produto novo para a linha;
  - palavras com número não geram parecido;
  - produto novo de outra linha entre os parecidos, com um único produto em `newProducts` (US2-6).

## Phase 4: User Story 3 - Desmarcar e associar manualmente (Priority: P2)

**Goal**: Desmarcar o cadastro, associar como na 017 e marcar de novo.

**Independent Test**: conforme a US3 da [Spec](spec.md).

- [ ] T006 [US3] **Desmarcar e marcar de novo** (Plan, etapa 4): caixa "Create new product" com as regras de grupo, de produto novo compartilhado e de linha removida do [Solutions, Estado da revisão](solutions.md#estado-da-revisão).

  Playwright com viewport de 360 px e mocks:
  - desmarcar e associar a um produto que não estava entre os parecidos;
  - linha desmarcada sem produto impedindo a confirmação;
  - marcar de novo com as sugestões;
  - desmarcar um grupo cujo produto novo era usado por outra linha deixa essa linha sem produto;
  - remover a única linha de um grupo tira o produto novo do envio.

## Phase 5: Entrega

- [ ] T007 [US1, US2, US3] **Validação com backend real** (Plan, etapa 5): em `receipt-import-integration.spec.ts`, importar um cupom com uma descrição repetida, um item que usa um parecido existente e um item novo. Confirmar e verificar no catálogo e na lista de compras:
  - um único produto para a descrição repetida;
  - nenhum produto novo para o item do parecido;
  - a categoria escolhida no produto novo.

  Depois, rodar os gates locais de frontend, tirar os screenshots de celular e abrir o PR para a `develop`.

## Dependencies & Execution Order

- O merge da spec na `develop` libera T001.
- T002 depende de T001. T004 depende de T002. T006 depende de T004. Mexem no mesmo componente, então são sequenciais.
- T003 depende de T002; T005 depende de T004; T007 depende de T006.

### Parallel Opportunities

- Nenhuma relevante: T002, T004 e T006 mexem no mesmo componente, e cada validação depende da sua task de tela.

## Implementation Strategy

1. MVP: T001 a T005 (US1 e US2, ambas P1) entregam a marcação automática e a defesa contra duplicação.
2. Depois a US3 (P2), desmarcar e marcar de novo, e a validação com backend real.

## Critério de conclusão

A feature termina quando:

- todas as tarefas acima estão concluídas;
- os gates de frontend do handbook passam: Frontend Build, ESLint, auditoria de dependências e Playwright;
- o PR para a `develop` segue o template do handbook, com os resultados reais e os screenshots de celular, e foi revisado por um revisor independente.
