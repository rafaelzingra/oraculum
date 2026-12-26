# Tasks: 076 - Live Shopping List

Feitas na `feat/076-live-shopping-list`, criada a partir da `spec/076-live-shopping-list` sem esperar merge, com PR único de docs e código (`metodo/modo-autonomo.md`), um commit por task com o ID. As regras ficam na spec e o desenho no Solutions.

- [x] T001 [US2] **Mesclar itens**: `mergeItems` em `utils/mergeItems.ts` com teste unitário em spec Playwright sem `page` (igual devolve a mesma referência; itens que ficam mantêm a posição, inclusive item adicionado localmente; novos no fim; removido; status e fixação) ([Solutions](solutions.md#componentes))
- [x] T002 [US1] **Hook de consulta**: `useLiveList` com 10 s, visibilidade, inatividade de 10 min, retomada no toque, uma por vez, descarte por mutação com `busy()` lendo ref (callback assíncrono), `scroll` em `window` com captura como atividade, falha silenciosa, 401 e cleanup; testado pelos testes de tela de `shopping-live.spec.ts` com relógio simulado (sem Vitest) ([Solutions](solutions.md#componentes))
- [x] T003 [US1] **Ligar na lista**: contador de mutações em `runMutation`, `onItems` com `mergeItems`, releitura de sugestões só quando a lista muda, em variante silenciosa (sem `setSuggestionError`), `onItems` limpando `loadError` não-auth, `onAuthExpired`; nada muda nas outras telas ([Solutions](solutions.md#componentes))
- [x] T004 [US1] **Testes e gates**: Playwright com uma página e servidor simulado compartilhado, em que a mudança "da outra sessão" é feita no estado do servidor, mais um teste com dois contextos do navegador (consulta presa não trava a próxima; cada mudança, inclusive finalizar, aparece em até 12 s; menu, confirmação e busca preservados; sem consulta oculta; falha de rede sem mensagem inclusive nas sugestões; recuperação após falha na primeira carga; parada por 10 min no teto de ~60 chamadas; diff sem backend, infra ou i18n); `tsc`, lint, suítes; roteiro "Como validar à mão" no PR ([Solutions](solutions.md#testes))

## Ordem

T001 e T002 independentes; T003 depois dos dois; T004 por último.
