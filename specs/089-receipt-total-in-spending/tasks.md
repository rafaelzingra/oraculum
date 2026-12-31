# Tasks: 089 - Receipt Total in Spending

Feitas na `feat/089-receipt-total-in-spending`, criada a partir da `spec/089-receipt-total-in-spending` sem esperar merge, com PR único de docs e código (`metodo/modo-autonomo.md`), um commit por task com o ID. As regras ficam na spec e o desenho no Solutions.

- [x] T001 [US1] **Coluna e total da compra**: migração `V26`, gravação do `receiptTotal` na criação, `total` e `undetailed` no `PurchaseResponse`, edição que preserva o total; paridade com compras sem total ([Solutions](solutions.md#dados))
- [x] T002 [US1] **Leitura do valor a pagar e rascunho**: parser, `receiptTotal`, `totalSource` e `completable` no rascunho, com fallback para a soma dos itens ([Solutions](solutions.md#componentes))
- [x] T003 [US3] **Completar total de nota já importada**: endpoint por chave de acesso (novo `PurchaseRepository.findByAccessKey`; chave repetida completa a mais antiga sem total), erros 400/404/409, mensagens pt/en e isolamento por família ([Solutions](solutions.md#contrato-de-api))
- [x] T004 [US1] **Insights pelo total da compra**: tipos e serviços do front, `purchaseCents` pelo `total`, `undetailedCents`; Painel herda; testes Vitest ([Solutions](solutions.md#componentes))
- [x] T005 [US1] **Linha final em Análises**: "Não detalhado" e "Desconto da nota" nas categorias, textos pt/en e teste de tela ([Solutions](solutions.md#componentes))
- [x] T006 [US2] **Total na revisão da nota**: "Total da nota" e "Sem detalhe"/"Desconto da nota" ao vivo, rótulo de soma quando não lido, envio do `receiptTotal` na confirmação ([Solutions](solutions.md#componentes))
- [x] T007 [US3] **Guardar total da nota na releitura**: botão na revisão de nota já importada e total informativo na edição da compra ([Solutions](solutions.md#componentes))
- [x] T008 [US1] **Testes, gates e prints**: ajuste dos specs existentes, Playwright a 360 e 1440 px, `tsc`, lint, Checkstyle, suítes; prints da revisão e de Análises, com e sem itens removidos, no PR

## Ordem

T001, T002 e T003 nessa ordem (backend); T004 depois de T001; T005 após T004; T006 após T002 e T004; T007 após T003 e T006; T008 por último.
