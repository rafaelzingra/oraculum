# Tasks: 078 - Safe Actions and Clear Errors

Feitas na `feat/078-safe-actions-and-clear-errors`, criada a partir da `spec/078-safe-actions-and-clear-errors` sem esperar merge, com PR único de docs e código (`metodo/modo-autonomo.md`), um commit por task com o ID. As regras ficam na spec e o desenho no Solutions.

- [ ] T001 [US4] **Base e textos**: `LoadError` e `Field` com `error` em `Visual.tsx`, chave `common.try_again`, reescrita dos textos de erro de sistema em pt e en, teste de i18n (mesmas chaves, sem termos proibidos) ([Solutions](solutions.md#componentes))
- [ ] T002 [US1] **Confirmar remover membro**: confirmação em linha em `FamilyPage`, chaves pt e en, teste Playwright (não chama antes de confirmar, "Manter" fecha, confirmar chama uma vez) ([Solutions](solutions.md#componentes))
- [ ] T003 [US2] **Tentar de novo nas telas**: `LoadError` em Lista de compras (sem lista), Histórico, Despensa, Análises, Receitas, Família, catálogo e demais cargas com erro, repetindo só a carga que falhou, testes Playwright por tela (500 e depois 200) ([Solutions](solutions.md#componentes))
- [ ] T004 [US3] **Compra manual por campo**: `validateDraft`, erros por campo e foco no primeiro, data de hoje, também na edição, espaço contra o botão "Ler cupom", testes de unidade e Playwright ([Solutions](solutions.md#componentes))
- [ ] T005 [US1] [US2] [US3] [US4] **Testes de tela e gates**: ajustar testes que usavam os textos antigos, prints em 360 px (confirmação do membro, compra manual com campos faltando, tela com "Tentar de novo") para o PR, roteiro "Como validar à mão"; `tsc`, lint e suítes ([Solutions](solutions.md#testes))

## Ordem

T001 primeiro; T002, T003 e T004 independentes entre si depois dele; T005 por último.
