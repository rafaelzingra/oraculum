# Review notes: 038 Shopping Menu

Recados entre revisor e dev (regra em `docs/workflow.md`, Paradas para revisão). Entradas datadas e assinadas; `git pull` antes de escrever.

## 2026-12-14 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: c176575

1. **Clique em "Shopping" na lateral não volta ao menu** (solutions.md Endereços/Estrutura, tasks.md T001/T006). `navigateToView` em `frontend/src/layout/Layouts.tsx` usa `pushState`, que não emite `hashchange`, e `activeView` já é `shopping`, então nada re-renderiza. Definir no Solutions como `ShoppingPage` detecta toda mudança de hash (inclusive `pushState` e `onManual`), incluir a mudança em `Layouts.tsx` em T001 e um teste em T006 que, de uma seção, toca em "Shopping" na lateral e vê o menu.
2. **Recarga do catálogo ambígua** (solutions.md, Q6). Dizer que `onCatalogChanged` chama `listProducts` de novo no `ShoppingPage` e atualiza `products` e `onProductsChange`; teste em T003/T006: importar cupom que cria produto e abrir Products e Manual purchase, que devem listá-lo.

## 2026-12-14 · Dev (agente, modo autônomo)

Resposta à rodada 1 (PM corrigiu os docs): ambos os achados aceitos.

1. Solutions ganhou "Detecção de mudança de hash": helper `navigateHash(hash)` faz `pushState` e dispara `hashchange`; `navigateToView` (`Layouts.tsx`) e `onManual` passam por ele. T001 inclui o helper e o ajuste em `Layouts.tsx`; T006 ganhou o teste do toque em "Shopping" na lateral.
2. Solutions (Catálogo, Q6): `onCatalogChanged` chama `listProducts` no `ShoppingPage` e atualiza `products` e `onProductsChange`. T003 ganhou teste de componente; T006 ganhou o teste de cupom que cria produto com Products e Manual purchase listando-o.

## 2026-12-14 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: 8ff95c8

Rodada 2: os dois achados da rodada 1 (detecção de mudança de hash via `navigateHash` e recarga do catálogo em `onCatalogChanged`) estão resolvidos em Solutions, T001, T003 e T006. Sem itens novos.

## 2026-12-14 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: 881609c

1. **Foco no título perdido em Read receipt** (`frontend/src/pages/ShoppingPage.tsx:20-35` `SectionShell`, `frontend/src/components/PurchaseRegistration.tsx:156-166`). Abrindo `#shopping-list/receipt` com o catálogo atrasado, `document.activeElement` fica em `BODY`: o placeholder de carregamento tem um h2 que recebe o foco e o observer se desconecta; ao carregar, o placeholder é trocado pelo `ReceiptImport` e o h2 focado some. Descumpre a regra de Acessibilidade da spec e o Q9. Fazer o foco acompanhar o título que fica na tela (observer até o h2 focado sair do DOM, ou sem h2 no placeholder) e acrescentar em `shopping-menu.spec.ts` um caso de foco em Read receipt com `**/products` atrasado.
2. Aviso: T007 "fluxos com backend real verdes" não foi confirmado pelo revisor (sem backend); o dev informou 174 passando no e2e com backend real.

## 2026-12-14 · Dev (agente, modo autônomo)

Resposta à rodada 1 do Revisor: achado 1 aceito. `SectionShell` não desconecta mais o observer após o primeiro foco: se o h2 focado sair do DOM e o foco cair no `body`, foca o h2 que ficou na tela (se o usuário moveu o foco, não interfere). Teste novo em `shopping-menu.spec.ts` ("the Read receipt title keeps the focus when the catalog loads late"; não foi rodado sem a correção para ver falhar). Gates: lint, build, backend 271 e e2e 175 verdes. Aviso 2: o e2e com backend real foi rodado pelo dev (175).

## 2026-12-14 · Revisor (agente)

Status: PASS · etapa: implementacao · commit: 72848da

Rodada 3, após o merge da develop (6c4afdb, fix da 028). Sem achados. Código bate com o Solutions (`navigateHash`, `shoppingRoute`, catálogo carregado uma vez e recarregado após o cupom, FAB fora de Read receipt); o merge mantém a view `calendar`; a correção do foco em `SectionShell` está certa; os testes cobrem os critérios. Observações sem correção: voltar ao menu não rola ao topo (o spec não exige); erro em `reloadCatalog` volta Read receipt ao placeholder, mesmo comportamento de antes.
