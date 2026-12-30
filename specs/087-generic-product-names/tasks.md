# Tasks: 087 - Generic Product Names

Feitas na `feat/087-generic-product-names`, criada a partir da `spec/087-generic-product-names` sem esperar merge, com PR único de docs e código (`metodo/modo-autonomo.md`), um commit por task com o ID. As regras ficam na spec e o desenho no Solutions. Sem BLOQUEIO.

- [ ] T001 [US1] **Antes**: prints em 360 px da revisão com cortes de frango, carne e um pack, para comparar no PR
- [x] T002 [US1] **Regra de nome**: `GenericName` (grupo, exclusão, `stripPackaging`, `nameFor`, `isGeneric`) com `GenericNameTest` ([Solutions](solutions.md#regra-de-nome))
- [x] T003 [US1] [US3] **Rascunho**: `genericName` e `genericCategory` no item, correção do nome da IA, descarte por exclusão, guarda no `ProductMatcher` e instrução da IA; testes de integração e do matcher ([Solutions](solutions.md#backend))
- [ ] T004 [US1] [US2] **Nome no frontend**: leitura de `genericName` e uso em `startReview` com categoria; unitários e ajuste dos specs da 037 e 080 ([Solutions](solutions.md#frontend))
- [ ] T005 [US4] **Valor com unidade diferente**: `receiptItemTotalInput`, `withProduct` e texto pt/en do aviso ([Solutions](solutions.md#frontend))
- [ ] T006 [US1] [US2] [US4] **Testes de tela e gates**: `receipt-generic-names.spec.ts`; paridade pt/en, `no-literal-text`, `tsc`, lint e suítes; prints de depois nos cenários da T001

## Ordem

T002 antes de T003; T003 antes de T004; T004 antes de T005 (mesmo arquivo); T001 antes de T004; T006 por último.
