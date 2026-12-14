# Tasks: Shopping Menu

**Input**: Documentos em `specs/038-shopping-menu/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md)

**Organization**: Tarefas por user story. Regras, endereços e decisões ficam na Spec e no Solutions; as tarefas só os referenciam.

**Bloqueio**: as tasks são feitas na `feat/038-shopping-menu`, criada a partir da `spec/038-shopping-menu` sem esperar merge, com PR único de docs e código (modo autônomo, `docs/workflow.md`). Um commit por task citando o ID.

## Phase 1: User Story 2 - Endereço por seção (Priority: P1)

**Independent Test**: conforme a US2 da [Spec](spec.md).

- [x] T001 [US2] **Endereços**: `shoppingRoute(hash)` e seu uso em `App.tsx` e `Layouts.tsx` (estado inicial, `hashchange` e item ativo), sem mudar as demais telas. Inclui `navigateHash` e o ajuste de `navigateToView` em `Layouts.tsx` para o clique em "Shopping" voltar ao menu ([Solutions, Endereços](solutions.md#endereços)). Testes unitários da função (menu, cada seção, desconhecido, não-Shopping).

## Phase 2: User Story 1 - Menu em grade (Priority: P1)

- [x] T002 [US1] **Menu e telas**: `ShoppingMenu`, cabeçalho de seção com foco no título, `ShoppingPage` renderizando só a seção, catálogo carregado no `ShoppingPage` e `ProductCatalog` por props ([Solutions, Estrutura e Catálogo](solutions.md#estrutura)).
- [x] T003 [US1] **Compras**: `PurchaseRegistration` por `section` (cupom, compra manual, histórico) e "Register manually" navegando para a compra manual (via `navigateHash`), e `onCatalogChanged` recarregando `listProducts` no `ShoppingPage` ([Solutions, Divisão do PurchaseRegistration](solutions.md#divisão-do-purchaseregistration) e [Catálogo](solutions.md#catálogo-q6)). Teste de componente: cupom que cria produto atualiza `products` e `onProductsChange`.
- [x] T004 [US1] **Cadastro de produto**: botão "Add product" que abre e fecha o formulário em Products ([Solutions, Cadastro de produto](solutions.md#cadastro-de-produto-q5)).

## Phase 3: User Story 3 - Ler cupom sempre à mão (Priority: P2)

- [ ] T005 [US3] **Botão flutuante e estilos**: botão "Read receipt" no menu e nas seções (fora do cupom), CSS do menu e do botão, 360 px ([Solutions, Botão flutuante](solutions.md#botão-flutuante-q3)).

## Phase 4: Fechamento

- [ ] T006 **Testes**: `frontend/tests/shopping-menu.spec.ts` e ajuste da navegação nos testes existentes de Shopping, sem mudar o que verificam. Inclui os testes de tocar em "Shopping" na lateral a partir de uma seção e de cupom que cria produto listado em Products e Manual purchase ([Solutions, Validação](solutions.md#validação)).
- [ ] T007 **Entrega**: fluxos de catálogo, cupom e compra com backend real verdes; sem rolagem horizontal a 360 px; screenshots no PR; gates verdes.

## Dependências

T001 antes de T002. T003 e T004 depois de T002. T005 depois de T003. T006 depois de T005. T007 por último.
