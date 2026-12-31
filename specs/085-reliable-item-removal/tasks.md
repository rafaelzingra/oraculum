# Tasks: 085 - Reliable Item Removal

Feitas na `feat/085-reliable-item-removal`, criada a partir da `spec/085-reliable-item-removal` sem esperar merge, com PR único de docs e código (`metodo/modo-autonomo.md`), um commit por task com o ID. As regras ficam na spec e o desenho no Solutions.

- [x] T001 [US1] [US2] [US3] **Remoção independente**: `removeItem` fora do `runMutation`, item escondido na hora, 409 como removido, falha devolve o item e relê a lista, leitura automática pausada durante a remoção, botão "Remover" sem `busy`; "Finalizar compra" e "Fixo" desligados enquanto houver remoção, com o motivo na faixa (R7); textos pt/en ([Solutions](solutions.md#componentes))
- [x] T002 [US2] [US4] **Fixo e sugestões**: 409 em "Fixo" tira o item sem erro; produtos removidos ficam fora de "Sugeridos" até finalizar ou recarregar ([Solutions](solutions.md#componentes))
- [x] T003 [US1] [US2] [US3] [US4] **Testes**: Playwright de quatro remoções (normal, lenta, 409), falha, fixar com 409, sugestões e leitura automática, 401/403 com mensagem de entrar de novo; C6 (finalizar e "Fixo" desligados durante remoção); reescrever em `frontend/tests/offline-list.spec.ts` a ação `remove` (linha 483), o teste das linhas 508-516 e o C10 (518-535), como no Solutions (nenhum teste afirma "Remover" desligado por `busy`) ([Solutions](solutions.md#testes))
- [x] T004 [US1] **Gates e prints**: `tsc`, lint e suítes; prints em 360 px de quatro itens e da falha, no PR

## Ordem

T001 primeiro; T002 depois (mesmo arquivo); T003 após T002; T004 por último.
