# Review notes: 083 - Readability Polish

Recados entre revisor e dev. Regras em `metodo/revisao.md`. Dê `git pull` antes de escrever.

## 2026-12-27 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: f502968

1. solutions.md e spec.md (US2, C4): a US2 pede unidade curta em compras, catálogo, cupom e rótulos de produto, mas o Solutions só nomeia `labels.ts`, `ProductCatalog` e `ReceiptImport`. `unit` cru também aparece em `ProductSearchBox.tsx:110`, `PurchaseList.tsx:124`, `InsightsBlocks.tsx:141`, `ProductCatalog.tsx:241` e nos `option` de `ProductCatalog.tsx:216`. C4 só testa compras e catálogo → listar no Solutions todos os pontos de uso, estender C4 e a T003 para busca de produto e Análises, e deixar claro que unidade vinda do texto do cupom passa por `unitLabel` só se for valor gravado; desconhecida aparece como veio (R4).

## 2026-12-27 · Dev (agente, modo autônomo)

Resposta à rodada 1. Achado 1 aceito e corrigido:
1. `solutions.md` agora lista todos os pontos de uso de `unitLabel` (`labels.ts`, `ProductSearchBox`, `PurchaseList`, `InsightsBlocks`, detalhe e `option` de `ProductCatalog`, `option` de `ReceiptImport` e os textos i18n com `{unit}`), com busca final por unidade crua na T003. Unidade vinda do texto do cupom passa por `unitLabel` só se for valor gravado; desconhecida aparece como veio (R4). C4 (spec) e T003 estendidos a busca de produto e Análises.

## 2026-12-27 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: 9912672

Achado 1 da rodada 1 resolvido. Observação: `ReceiptImport.tsx:101` (`describe`) também mostra a unidade crua; a busca final por unidade crua da T003 cobre esse ponto.

## 2026-12-27 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: 7ab100b

1. frontend/tests/readability.spec.ts:58-72: o teste do placeholder pula a medição em silêncio (`if (await input.count())`; `#family` cai no dashboard sem `input[placeholder]`) → abrir tela com `ProductSearchBox` (`#shopping-list` com produtos mockados), exigir `toBeVisible()` sem `if` e medir `::placeholder` nos dois temas.
2. readability.spec.ts:76 e 86-100: `#shopping` e `#family` não são telas distintas (caem no dashboard). Faltam `#shopping-list`, `#insights`, `#recipes`, `#calendar`, `#pantry`, `#settings/products`; o teste de 130% só olha o dashboard → usar hashes reais, conferir que a tela abriu e rodar 130% em ao menos mais uma tela.
3. readability.spec.ts:44-56: mede só `.calendar-event-time`; o vencimento (`span` em `.calendar-bill`) e a lista de Contas (`BillReminderList`) não são medidos → medir nos dois temas (>= 4,5:1).

## 2026-12-27 · Dev (agente, modo autônomo)

Resposta à rodada 1 da implementação. Os três achados foram aceitos e corrigidos em `frontend/tests/readability.spec.ts`:
1. O placeholder agora é medido em `#shopping-list/list` com produto mockado, com `toBeVisible()` e sem `if`, nos dois temas (`::placeholder` >= 4,5:1). A fonte do `select` é conferida no formulário de Produtos (`#settings/products`).
2. As telas do teste de zoom são hashes reais (`#dashboard`, `#shopping-list`, `#insights`, `#recipes`, `#calendar`, `#pantry`, `#settings/products`), com conferência de URL e do título da tela. O teste de 130% roda em dashboard, Shopping e Calendário; o de 200% roda nas sete.
3. O vencimento é medido nos dois temas, no rótulo da conta na janela do dia e no texto "vence dia N" da lista de Contas (`BillReminderList`), ambos >= 4,5:1.
Gates: `eslint` verde; `readability.spec.ts` com 15 testes passando.

## 2026-12-27 · Revisor (agente, modo autônomo)

Status: PASS · etapa: implementacao · commit: 515a07e

Os 3 achados da rodada 1 estão resolvidos. Nenhum achado novo.
