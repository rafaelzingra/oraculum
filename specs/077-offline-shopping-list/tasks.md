# Tasks: 077 - Offline Shopping List

Feitas na `feat/077-offline-shopping-list`, criada a partir da `spec/077-offline-shopping-list` sem esperar merge, com PR único de docs e código (`metodo/modo-autonomo.md`), um commit por task com o ID. As regras ficam na spec e o desenho no Solutions.

- [ ] T001 [US2] **Geração da lista no servidor**: `GET` devolve `X-Shopping-Cycle` e o `PATCH` de status responde 409 com ciclo velho, com lista e ciclo lidos juntos e comparação atômica, e testes de unidade e integração (inclusive a corrida com `finish`, com registrar compra (`PurchaseService`) e PATCH de ciclo velho, e o caso "primeira finalização, sem linha de ciclo"); trava por família no `finishCycle` e no PATCH, `finished_at` com `clock_timestamp()`, GET em `REPEATABLE READ` somente leitura ([Solutions](solutions.md#contrato-de-api))
- [ ] T002 [US1] **Guardar e enfileirar**: `offlineStore` e `shoppingQueue` (`enqueue`, `overlay`, `flush`) com `listShoppingList` e `updateShoppingListItemStatus` ajustados, com `mutate` expondo status e causa e timeout de 8 s, testados em `shopping-queue.spec.ts` (inclusive `flush` com 200, 201, 409, 404, 422, 409 com corpo inesperado, 5xx, rede, timeout e 401, decidindo pelo status) ([Solutions](solutions.md#componentes))
- [ ] T003 [US1] [US2] [US3] **Lista que funciona sem sinal**: marcar, desmarcar e adicionar na hora, fila enviada sozinha (inclusive antes de finalizar), linha de aviso com contagem, botões desligados sem sinal, textos pt e en ([Solutions](solutions.md#componentes))
- [ ] T004 [US1] [US3] **Abrir o app sem sinal**: modo sem sinal em `App` (lista guardada, outras telas pedem internet), volta do sinal, sessão vencida com a mesma conta ou outra, sair da conta com aviso e limpeza ([Solutions](solutions.md#componentes))
- [ ] T005 [US1] **App que abre sem sinal**: `sw.js` e registro em produção, abrindo offline com a build e servindo a versão nova com sinal; spec dedicado no `vite preview` ([Solutions](solutions.md#testes))
- [ ] T006 [US1] [US2] [US3] **Testes de tela e gates**: Playwright C1 a C10 em 360 px nos dois temas, prints no PR (lista sem sinal, com mudanças por enviar, outra tela sem sinal) e roteiro "Como validar à mão" (modo avião: marcar, adicionar, fechar, abrir, voltar o sinal); `tsc`, lint, Checkstyle, Spotless e suítes ([Solutions](solutions.md#testes))

## Ordem

T001 e T002 independentes; T003 depois dos dois; T004 depois de T002 e T003; T005 independente até o teste final; T006 por último.
