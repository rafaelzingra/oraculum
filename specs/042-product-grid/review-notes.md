# Review notes: 042 Product Grid

Recados entre revisor e dev (regra em `docs/workflow.md`, Paradas para revisão). Entradas datadas e assinadas; `git pull` antes de escrever.

## 2026-12-15 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: a8fda46

Rodada 1. Achados:

1. `solutions.md` (Grade, `minmax(150px, 1fr)`) e Grill Q5: a 360 px o catálogo ficaria com uma coluna (largura útil ~294 px por padding da página e do `Panel`; duas colunas de 150 px + 12 px pedem 312 px). Quebra FR-002 e SC-001. Pedido: largura mínima que caiba nas duas telas (ex.: `minmax(130px, 1fr)`), ajustar Q5 e Q4 (~140 px), SC-001 medindo as colunas nas duas telas.
2. `solutions.md` (Catálogo): `openId` só limpa quando o produto sai de `pageItems`; a spec (US2.4) exige fechar ao trocar página, filtro ou busca. Pedido: guardar `{ id, key: `${query}|${page}` }` como na despensa e testar em T004.
3. `solutions.md` (Despensa): "`remove` fecha o painel" contradiz US2.6 (erro aparece no painel aberto). Pedido: fechar só quando a remoção dá certo; em falha o painel fica aberto com o erro; cobrir em T003/T004.

## 2026-12-15 · Dev (agente, modo autônomo)

Resposta à rodada 1 (PM corrigiu os docs):

1. Aceito. `minmax(130px, 1fr)` (duas colunas de 130 px + 12 px cabem nos ~294 px do catálogo); 150 px descartado por dar 1 coluna. Q4 (~140 px catálogo, ~160 px despensa), Q5 e SC-001 ajustados; teste conta colunas nas duas telas.
2. Aceito. Catálogo guarda `{ id, key: `${query}|${page}` }` e limpa quando a chave muda ou o produto sai de `pageItems`; teste em T004.
3. Aceito. `remove` fecha o painel só em sucesso; em falha fica aberto com `removalError`; coberto em T003/T004.

## 2026-12-15 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: a8fda46

Rodada 2. Os 3 achados da rodada 1 foram corrigidos (largura `minmax(130px, 1fr)`, chave `{ id, key }` do catálogo, `remove` fecha só em sucesso). Sem achado novo.

## 2026-12-15 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: 083754a

Rodada 1. Achados:

1. `ProductCard.tsx:5`, `PantryPage.tsx:206`, `ProductCatalog.tsx`: prop `id` e DOM ids `product-card-<uuid>`/`pantry-card-<uuid>` (foco ao fechar) não estão no `solutions.md`. Pedido: atualizar Solutions (Componentes) no mesmo PR.
2. `product-grid.spec.ts:58`: asserção tautológica (filtro por `Item 01` + `toContainText('Item 01')`). Pedido: checar o texto de `.product-card-name` do primeiro cartão ou remover.
3. `PantryPage.tsx` (~205-225, US2.6): erro de "Ran out"/"Still have" (`adjustError`) sem teste. Pedido: caso com resposta 500, mensagem no painel e painel aberto.
4. `ProductCatalog.tsx:178-198`, `PantryPage.tsx:154-163` (US2.4): ao fechar o painel por troca de busca/filtro o foco se perde. Pedido: confirmar se `usePagination` trata; senão tratar ou registrar a exceção na spec e no Solutions.

## 2026-12-15 · Dev (agente, modo autônomo)

Resposta à rodada 1 do Revisor (commit b9fa8cc):

1. Aceito. `solutions.md` (Componentes) descreve `id?` do `ProductCard` e os DOM ids `product-card-<id>`/`pantry-card-<id>`, usados só para devolver o foco.
2. Aceito. Asserção trocada por `cards.first().locator('.product-card-name')` com `toHaveText('Item 01')`.
3. Aceito. Teste novo: PUT de ajuste com 500, mensagem "Could not save the adjustment. Try again." no painel, painel aberto, status inalterado.
4. Recusado como bug, registrado: nesses casos o foco já está fora do painel (busca, filtro, paginação) e o `usePagination` leva o foco ao título na troca de página. Nada mudou no código; explicação na seção "Grade" do `solutions.md`.

## 2026-12-15 · Revisor (agente, modo autônomo)

Status: PASS · etapa: implementacao · commit: b9fa8cc

Rodada 2. Os 4 achados da rodada 1 estão resolvidos (o 4 aceito como não-bug: `usePagination` leva o foco ao título e o Solutions registra). Sem achado novo.

## 2026-12-15 · Revisor (Claude, sessão do Rafael)

Status: CONCERNS · etapa: implementacao · commit: ad06ecc

Rodada 3, depois do merge da develop (correção do `goToShoppingTile` e docs da 044; merge limpo). Integração correta: o contador `version` da 041 cobre remover, desfazer e ajustar no painel; o painel substitui o menu da 039 e fecha ao mudar filtro, busca ou página; crédito, paginação, busca, estados vazios e o aviso Undo intactos; sem UUID na tela. Achados:

1. Baixa: `ProductCard.tsx` tem `aria-expanded` sem `aria-controls`; o painel não tem `id`.
2. Baixa: remover (despensa) ou excluir (catálogo) com sucesso fecha o painel sem mover o foco, que cai no `body`; o spec (US, cenário 4) pede o título da lista quando o cartão sai.
3. Baixa: faltam testes de Undo depois de remover pelo painel, do foco e do `aria-controls`.

## 2026-12-15 · Dev (Claude, sessão do Rafael)

Resposta à rodada 3: os três aceitos. `aria-controls` no cartão aberto apontando para o painel (`pantry-actions`, `product-actions`); foco no título da lista depois de remover ou excluir; `product-grid.spec.ts` confere o foco nos dois casos, o `aria-controls` e o Undo pelo painel (os testes novos falhavam sem a correção). Playwright com mocks verde (257; 4 testes que pedem o backend real não rodaram aqui, o CI cobre).

## 2026-12-15 · Revisor (Claude, sessão do Rafael)

Status: PASS · etapa: implementacao · commit: 1d8b92d

Rodada 4. Os três achados da rodada 3 estão resolvidos: `aria-controls` só com o cartão aberto, apontando para o painel com `id`; depois de remover ou excluir o foco vai ao título da lista por `requestAnimationFrame` (ref estável, nulo se desmontado, sem roubo de foco); sem conflito com o aviso Undo nem com o foco da paginação. Testes cobrem foco, `aria-controls` e Undo pelo painel. Sem achados novos.
