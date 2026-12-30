# Tasks: 086 - Known Market on Receipt

Feitas na `feat/086-known-market-on-receipt`, criada a partir da `spec/086-known-market-on-receipt` sem esperar merge, com PR único de docs e código (`metodo/modo-autonomo.md`), um commit por task com o ID. As regras ficam na spec e o desenho no Solutions.

- [x] T001 [US1, US3] **Mercado sugerido no servidor**: `AccessKey.cnpj/cnpjRoot`, consultas no `PurchaseRepository`, campo `suggestedStore` no rascunho (exato, depois rede; falha vira `null`) e testes de integração e unitários ([Solutions](solutions.md#dados))
- [x] T002 [US1, US2] **Tela preenche o mercado**: tipo e guarda do campo, mercado selecionado na entrada da revisão e "criar mercado" aberto com o nome da nota quando não há sugestão ([Solutions](solutions.md#componentes))
- [x] T003 [US1, US2] **Testes de tela**: Playwright dos casos do Solutions; ajuste, sem enfraquecer, de todos os specs do Playwright que mockam `receipt-imports` e presumiam seletor vazio ([Solutions](solutions.md#testes))
- [x] T004 [US1, US2] **Gates e prints**: `tsc`, lint e suítes; prints em 360 px com mercado reconhecido e com mercado novo, no PR

## Ordem

T001 primeiro; T002 depois (consome o campo); T003 após T002; T004 por último.
