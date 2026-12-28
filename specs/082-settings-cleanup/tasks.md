# Tasks: 082 - Settings Cleanup

Feitas na `feat/082-settings-cleanup`, criada a partir da `spec/082-settings-cleanup` sem esperar merge, com PR único de docs e código (`metodo/modo-autonomo.md`), um commit por task com o ID. As regras ficam na spec e o desenho no Solutions.

- [x] T001 [US1] [US2] [US3] **Base comum**: `.settings-row` (44 px), remoção do `min-height: 38px` e do CSS morto, chaves de i18n novas e ajustadas em pt e en ([Solutions](solutions.md#componentes))
- [x] T002 [US2] **Produtos na janela pequena**: `ProductCatalog` usa `CalendarDayDialog`; remove `ProductActions` se sem outro uso; testes adaptados ([Solutions](solutions.md#componentes))
- [x] T003 [US1] **Família em linhas**: sem selo, membros primeiro, linha com bonequinho, nome e papel, janela do membro (editar, responsável, principal, remover com confirmação) e janela "Adicionar membro"; testes adaptados ([Solutions](solutions.md#componentes))
- [ ] T004 [US3] **Mercados em linhas**: linha com última compra, janela com ações e compras do mercado, "Adicionar mercado" em janela, "Cancelar", sem os dois blocos antigos; testes adaptados ([Solutions](solutions.md#componentes))
- [ ] T005 [US1] [US2] [US3] **Gates e prints**: Playwright de alvos >= 44 px e altura da aba Mercados com 14 compras < 2 viewports em 360 px; `tsc`, lint e suítes; busca por textos e seletores antigos em `frontend/tests`; prints de antes e depois das três abas e das janelas em 360 px e 1440 px no PR

## Ordem

T001 primeiro; T002, T003 e T004 independentes entre si; T005 por último.
