# Tasks: 079 - Shopping List First

Feitas na `feat/079-shopping-list-first`, criada a partir da `spec/079-shopping-list-first` sem esperar merge, com PR único de docs e código (modo autônomo, `metodo/modo-autonomo.md`), um commit por task com o ID. As regras ficam na spec e o desenho no Solutions. Sem BLOQUEIO.

- [x] T001 [US1] **Sugestões recolhidas**: linha "Sugeridos (N)" com `aria-expanded`, aberta sozinha com a lista vazia, estilos e estado sem persistência ([Solutions](solutions.md#sugestões-recolhidas-shoppinglisttsx-rendersuggestions))
- [x] T002 [US2] **Botões com o efeito claro**: "Adicionar", "Adicionar todas" e "Dispensar" com nomes acessíveis, chaves novas em pt e en e remoção das sem uso ([Solutions](solutions.md#textos-i18nptenshoppingts-q3))
- [x] T003 [US3] **Botão flutuante**: só no menu de Compras e no Histórico ([Solutions](solutions.md#botão-flutuante-shoppingpagetsx-q5))
- [x] T004 **Testes e gates**: Playwright conforme [Solutions](solutions.md#testes), ajuste de `long-lists.spec.ts`, `shopping-menu.spec.ts` e `interface-review.spec.ts`; prints de antes e depois em 360 e 1440 px (recolhidas, abertas e lista vazia); paridade pt/en, `no-literal-text`, `tsc`, lint e suítes verdes

## Ordem

T001 e T002 juntos na mesma área (T001 antes); T003 independente; T004 por último.
