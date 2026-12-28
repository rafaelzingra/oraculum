# Tasks: 084 - Bills Below Upcoming

Feitas na `feat/084-bills-below-upcoming`, criada a partir da `spec/084-bills-below-upcoming` sem esperar merge, com PR único de docs e código (`metodo/modo-autonomo.md`), um commit por task com o ID. As regras ficam na spec e o desenho no Solutions.

- [x] T001 [US1] **Coluna do "Vem aí" e das contas**: contêiner `calendar-side` no `FamilyCalendar`, CSS da coluna e fim do `grid-column: 1 / -1` das contas; o diálogo vira irmão do contêiner e `calendar-day-dialog.spec.ts` e `bill-*.spec.ts` (diálogo, foco, retorno de foco) seguem passando ([Solutions](solutions.md#componentes))
- [x] T002 [US1] **Conteúdo cabe na coluna**: nomes compridos, botões, confirmação de exclusão e paginação sem rolagem lateral, também a 130% ([Solutions](solutions.md#componentes))
- [x] T003 [US1] **Testes de layout**: Playwright a 1440, 1099 e 360 px (largura, vão, ordem, mês estável, sem rolagem lateral); ajuste de testes antigos ([Solutions](solutions.md#testes))
- [x] T004 [US1] **Gates e prints**: `tsc`, lint e suítes; prints de antes e depois em 360 px e 1440 px, lista recolhida e aberta, no PR

## Ordem

T001 primeiro; T002 depois (mesmo CSS); T003 após T002; T004 por último.
