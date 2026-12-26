# Tasks: 076 - Live Shopping List

Feitas na `feat/076-live-shopping-list`, criada a partir da `spec/076-live-shopping-list` sem esperar merge, com PR único de docs e código (`metodo/modo-autonomo.md`), um commit por task com o ID. As regras ficam na spec e o desenho no Solutions.

- [ ] T001 [US2] **Mesclar itens**: `mergeItems` em `utils/mergeItems.ts` com teste unitário (igual devolve a mesma referência; ordem do servidor; item novo, removido, status e fixação) ([Solutions](solutions.md#componentes))
- [ ] T002 [US1] **Hook de consulta**: `useLiveList` com 10 s, visibilidade, inatividade de 10 min, retomada no toque, uma por vez, descarte por mutação, falha silenciosa, 401 e cleanup; teste unitário com tempo simulado ([Solutions](solutions.md#componentes))
- [ ] T003 [US1] **Ligar na lista**: contador de mutações em `runMutation`, `onItems` com `mergeItems`, releitura de sugestões só quando a lista muda, `onAuthExpired`; nada muda nas outras telas ([Solutions](solutions.md#componentes))
- [ ] T004 [US1] **Testes e gates**: Playwright com duas sessões da mesma família (cada mudança aparece na outra em até 12 s; menu, confirmação e busca preservados; sem consulta oculta); `tsc`, lint, suítes; roteiro "Como validar à mão" no PR ([Solutions](solutions.md#testes))

## Ordem

T001 e T002 independentes; T003 depois dos dois; T004 por último.
