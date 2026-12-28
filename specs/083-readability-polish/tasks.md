# Tasks: 083 - Readability Polish

Feitas na `feat/083-readability-polish`, criada a partir da `spec/083-readability-polish` sem esperar merge, com PR único de docs e código (`metodo/modo-autonomo.md`), um commit por task com o ID. As regras ficam na spec e o desenho no Solutions.

- [x] T001 [US1] **Contraste e fonte**: hora e vencimento, `--color-placeholder`, dia do mês vizinho e `select` com a fonte do app; teste de contraste estendido nos dois temas, com medição do estilo renderizado ([Solutions](solutions.md#componentes))
- [ ] T002 [US1] **Letra aumentada**: cabeçalho e barra inferior sem cobrir nem cortar a 130%, sem rolagem lateral a 200%, com Playwright a 360 px ([Solutions](solutions.md#testes))
- [ ] T003 [US2] **Unidades curtas**: `unitLabel` com chaves pt e en, usado em todos os pontos listados no Solutions (compras, catálogo e seus selects, busca de produto, Análises, cupom, rótulos), com busca final por unidade crua; testes antigos atualizados ([Solutions](solutions.md#componentes))
- [ ] T004 [US3] **Telas vazias com próximo passo**: frase e botão em Análises, Histórico, Produtos e Lista, textos pt e en ([Solutions](solutions.md#componentes))
- [ ] T005 [US4] **Entrada pelo Google**: título "Entre no Oraculum", Google primeiro e principal, e-mail e senha embaixo ([Solutions](solutions.md#componentes))
- [ ] T006 [US1] [US2] [US3] [US4] **Gates e prints**: `tsc`, lint e suítes; prints de antes e depois em 360 px nos dois temas (entrada, calendário, cabeçalho a 130%) no PR

## Ordem

T001 primeiro; T002 depois dele (mesmo CSS); T003, T004 e T005 independentes; T006 por último.
