# Tasks: 088 - Quick Product by Name

Feitas na `feat/088-quick-product-by-name`, criada a partir da `spec/088-quick-product-by-name` sem esperar merge, com PR único de docs e código (`metodo/modo-autonomo.md`), um commit por task com o ID. As regras ficam na spec e o desenho no Solutions.

- [ ] T001 [US1] **Dados e `ProductResponse`**: migration V25 (`provisional`), `Product`, `ProductRepository`, `update` zerando a marca e `provisional` nas respostas ([Solutions](solutions.md#dados))
- [ ] T002 [US1] **`POST /products/quick`**: cria ou reaproveita por `NameKey`, com trava da família e testes de unidade e integração ([Solutions](solutions.md#contrato-de-api))
- [ ] T003 [US2] **`suggest-category` e `complete`**: endpoints, regras de provisório e falha da IA ignorada, com testes ([Solutions](solutions.md#contrato-de-api))
- [ ] T004 [US1] **Cliente e função pura**: `services/product.ts`, `utils/quickProduct.ts` e testes de unidade ([Solutions](solutions.md#componentes))
- [ ] T005 [US1] **Opção "Adicionar «nome»" na lista**: `ProductSearchBox` com `createOption`, ligação a `addShoppingListItem`, sem sinal desligado, catálogo vazio ativo, textos pt e en ([Solutions](solutions.md#componentes))
- [ ] T006 [US2] **IA em segundo plano**: `suggestProductCategory` depois de pôr na lista, sem atrasar o item ([Solutions](solutions.md#componentes))
- [ ] T007 [US3] **Atalho no registro e edição de compra**: `PurchaseFormFields` cria e escolhe o produto ([Solutions](solutions.md#componentes))
- [ ] T008 [US2] **Correção pela nota**: `ReceiptImport` chama `completeProduct` depois de salvar a compra ([Solutions](solutions.md#componentes))
- [ ] T009 [US1] **Testes de tela, gates e prints**: Playwright dos fluxos, `tsc`, lint e suítes; prints em 360 px da busca sem resultado e do item na lista, no PR ([Solutions](solutions.md#testes))

## Ordem

T001 a T003 em sequência (mesmo serviço); T004 após T002; T005 após T004; T006 após T003 e T005; T007 e T008 após T004 e T003; T009 por último.
