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
