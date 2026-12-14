# Review notes: 038 Shopping Menu

Recados entre revisor e dev (regra em `docs/workflow.md`, Paradas para revisão). Entradas datadas e assinadas; `git pull` antes de escrever.

## 2026-12-14 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: c176575

1. **Clique em "Shopping" na lateral não volta ao menu** (solutions.md Endereços/Estrutura, tasks.md T001/T006). `navigateToView` em `frontend/src/layout/Layouts.tsx` usa `pushState`, que não emite `hashchange`, e `activeView` já é `shopping`, então nada re-renderiza. Definir no Solutions como `ShoppingPage` detecta toda mudança de hash (inclusive `pushState` e `onManual`), incluir a mudança em `Layouts.tsx` em T001 e um teste em T006 que, de uma seção, toca em "Shopping" na lateral e vê o menu.
2. **Recarga do catálogo ambígua** (solutions.md, Q6). Dizer que `onCatalogChanged` chama `listProducts` de novo no `ShoppingPage` e atualiza `products` e `onProductsChange`; teste em T003/T006: importar cupom que cria produto e abrir Products e Manual purchase, que devem listá-lo.
