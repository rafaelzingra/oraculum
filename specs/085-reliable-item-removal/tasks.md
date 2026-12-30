# Tasks: 085 - Reliable Item Removal

Feitas na `feat/085-reliable-item-removal`, criada a partir da `spec/085-reliable-item-removal` sem esperar merge, com PR único de docs e código (`metodo/modo-autonomo.md`), um commit por task com o ID. As regras ficam na spec e o desenho no Solutions.

- [ ] T001 [US1] [US2] [US3] **Remoção independente**: `removeItem` fora do `runMutation`, item escondido na hora, 409 como removido, falha devolve o item e relê a lista, leitura automática pausada durante a remoção, botão "Remover" sem `busy`; textos pt/en ([Solutions](solutions.md#componentes))
- [ ] T002 [US2] [US4] **Fixo e sugestões**: 409 em "Fixo" tira o item sem erro; produtos removidos ficam fora de "Sugeridos" até finalizar ou recarregar ([Solutions](solutions.md#componentes))
- [ ] T003 [US1] [US2] [US3] [US4] **Testes**: Playwright de quatro remoções (normal, lenta, 409), falha, fixar com 409, sugestões e leitura automática, 401/403 com mensagem de entrar de novo; reescrever para R1 os testes que afirmam "Remover" desligado por `busy`: procurar em `frontend/tests/shopping-*.spec.ts` e `offline-list.spec.ts` (busca na spec não achou nenhum; o de `offline-list.spec.ts:204` é sem sinal e fica) ([Solutions](solutions.md#testes))
- [ ] T004 [US1] **Gates e prints**: `tsc`, lint e suítes; prints em 360 px de quatro itens e da falha, no PR

## Ordem

T001 primeiro; T002 depois (mesmo arquivo); T003 após T002; T004 por último.
