# Tasks: Mobile Experience

**Input**: Documentos em `specs/021-mobile-experience/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md)

**Organization**: Tarefas por user story. Regras e decisões ficam na Spec e no Solutions; as tarefas só os referenciam.

**Bloqueio**: liberadas depois do merge da spec na `develop`. A implementação acontece em `feat/021-mobile-experience`, com um commit por task citando o ID.

## Phase 1: User Story 1 - Navegar com uma mão (Priority: P1)

**Independent Test**: conforme a US1 da [Spec](spec.md).

- [x] T001 [US1] **Shell no celular** (Plan, etapa 1): `Layouts.tsx` e `App.css` conforme [Solutions, Navegação](solutions.md#navegação-barra-inferior-q1-q2): barra inferior, marca na barra superior, busca e sino ocultos, padding inferior do conteúdo e `scroll-padding-bottom`, `.receipt-confirm` acima da barra. Reescrever `store-list.spec.ts` (linhas 36-41) e `federated-auth.spec.ts` (linhas 122-139) para a barra inferior ([Solutions, Validação](solutions.md#validação)). Suíte Playwright existente verde.
- [x] T002 [US1] **Teste da US1** em `frontend/tests/mobile-experience.spec.ts` (viewport 360 x 740, mocks): destinos, sem família só Family, `aria-current`, alturas de 44 px, troca de área ao topo, sem barra inferior a 1280 px.

## Phase 2: User Story 2 - Lista de compras no mercado (Priority: P1)

- [x] T003 [US2] **Lista em cartões** (Plan, etapa 2) em `ShoppingList.tsx` e `App.css`: status de 44 px, item concluído riscado com texto, botão `More` e menu com "Remove" ([Solutions, Lista de compras](solutions.md#lista-de-compras-q3)). Desktop sem mudança.
- [x] T004 [US2] **Teste da US2** no mesmo arquivo: cartões, status em um toque, menu e remoção, "Remove" invisível antes do menu, estados carregando, vazio e erro. Ajustar `shopping-list-*.spec.ts` só se um teste existente quebrar, sem mudar o que verifica.

## Phase 3: User Story 3 - Registrar compra no celular (Priority: P1)

- [x] T005 [US3] **Botão flutuante** (Plan, etapa 3) em `ShoppingPage.tsx`, `ReceiptImport.tsx` (`id` no `Panel`, `tabIndex={-1}` no `h2`) e `App.css` ([Solutions, Botão flutuante](solutions.md#botão-flutuante-read-receipt-q4)): "Read receipt" mostra o painel e foca o `h2`, some na revisão, com padding inferior extra na Shopping. `Visual.tsx` não muda.
- [x] T006 [US3] **Registro de compra e "Purchases" em cartões** em `PurchaseRegistration.tsx`, `PurchaseList.tsx` e `App.css` ([Solutions, Registro de compra](solutions.md#registro-de-compra-e-purchases-q5)). Textos, rótulos e validações iguais.
- [x] T007 [US3] **Teste da US3** no mesmo arquivo: FAB acima da barra, `h2` focado e painel `toBeInViewport`, último conteúdo da Shopping fora de baixo do FAB (`boundingBox` acima do FAB após rolar até o fim), último campo do formulário de compra `toBeInViewport` após `focus()`, escondido na revisão com a confirmação acima da barra, compra de dois itens em cartões, `inputmode="decimal"`, "Purchases" em cartões.

## Phase 4: Fechamento

- [x] T008 **Rolagem horizontal e regressão** (Plan, etapa 4): teste de `scrollWidth <= innerWidth` a 360 px em Family, Shopping (com lista, revisão e compras), Pantry e Markets; correções locais de estouro ([Solutions, Sem rolagem horizontal](solutions.md#sem-rolagem-horizontal-q6)); alvos de 44 px medidos (SC-002). Suíte Playwright completa e lint/build do frontend verdes.
- [x] T009 **Status**: marcar a 021 como concluída em `docs/product-vision.md` (tabela de status) ao final do PR de implementação, com a observação do PR.

## Dependências

T001 antes de T003 e T005 (espaço da barra). Cada teste (T002, T004, T007) vem logo após a sua implementação. T008 por último.
