# Tasks: 078 - Safe Actions and Clear Errors

Feitas na `feat/078-safe-actions-and-clear-errors`, criada a partir da `spec/078-safe-actions-and-clear-errors` sem esperar merge, com PR único de docs e código (`metodo/modo-autonomo.md`), um commit por task com o ID. As regras ficam na spec e o desenho no Solutions.

- [x] T001 [US4] **Base e textos**: `LoadError` e `Field` com `error` em `Visual.tsx`, chave `common.try_again`, reescrita dos textos de erro de sistema em pt e en, teste de i18n restrito à lista fechada de mensagens de sistema do Solutions (mesmas chaves, sem termos proibidos) ([Solutions](solutions.md#componentes))
- [x] T002 [US1] **Confirmar remover membro**: confirmação em linha em `FamilyPage`, chaves pt e en, teste Playwright (não chama antes de confirmar, "Manter" fecha, confirmar chama uma vez) ([Solutions](solutions.md#componentes))
- [x] T003 [US2] **Tentar de novo nas telas**: `LoadError` na Lista de compras (sem lista), Histórico, Despensa, Análises, Receitas (US2.1) e em `FamilyPage` (`familyLoadError`, `membersLoadError`), `ProductCatalog`, `ProductsTab`, `ShoppingPage` e `PurchaseRegistration` (US2.3), com `canRetry` falso e `authExpired` no estado de cada tela (os serviços de leitura já devolvem `authExpired` e não mudam; a mudança é só nas telas, que guardam `{ message, authExpired }`); `StorePage` com dois blocos (mercados e histórico), cada um repetindo só a sua leitura; `App.tsx` ganha `onRetryFamily` e `onRetryMembers` para a `FamilyPage`; testes da US2.4 (sessão vencida sem botão); `AdminPage` e `ReceiptImport` ficam de fora; repete só a carga que falhou; um teste Playwright por tela listada (500 e depois 200) ([Solutions](solutions.md#componentes))
- [ ] T004 [US3] **Compra manual por campo**: `validateDraft`, erros por campo e foco no primeiro, data de hoje, também na edição, espaço contra o botão "Ler cupom", testes de unidade e Playwright ([Solutions](solutions.md#componentes))
- [ ] T005 [US1] [US2] [US3] [US4] **Testes de tela e gates**: ajustar testes que usavam os textos antigos, prints em 360 px (confirmação do membro, compra manual com campos faltando, tela com "Tentar de novo") para o PR, roteiro "Como validar à mão"; `tsc`, lint e suítes ([Solutions](solutions.md#testes))

## Ordem

T001 primeiro; T002, T003 e T004 independentes entre si depois dele; T005 por último.
