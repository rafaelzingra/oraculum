# Review notes: 072 Pantry Action Dialog

Recados entre revisor e dev (regra em `docs/workflow.md`, Paradas para revisão). Entradas datadas e assinadas; `git pull` antes de escrever.

## 2026-12-24 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: feaf066

1. [trabalho] solutions.md (Comportamento): `adjust`/`remove` chamam `setOpenId(null)` sem passar por `closePanel`; foco não volta ao cartão em Safari iOS (elemento ativo = body). Usar `returnFocus={() => document.getElementById('pantry-card-<id>')}` e fechar no sucesso só se `openId.id` ainda for o do item que agiu.
2. [trabalho] solutions.md (Janela, CSS): `.day-dialog--compact` fica na janela filha, mas `align-items: flex-end` está em `.day-dialog-backdrop` (`App.css:360`). Definir classe `day-dialog-backdrop--compact` (ou `:has()`) e listar as regras sobrescritas (width 100%, border-radius, max-width 480px do @media) nos dois pontos de corte.
3. [trabalho] spec.md (SC-001) e solutions.md (Testes): "cerca de 200 px" não é testável. Fixar "≤ 200 px com título de uma linha e sem erro", medido por `boundingBox().height`.
4. [trabalho] tasks.md (T003) e solutions.md (Testes): faltam testes para fechar durante a ação (Q4), erro limpo ao reabrir (Q6), botões desabilitados sem segunda requisição (Q3), troca de idioma com a janela aberta, "voltar" do celular.
5. [trabalho] solutions.md/tasks.md: `PantryPage` ainda passa `controls="pantry-actions"` e `product-grid.spec.ts:166-167` afirma `aria-controls`/`id=pantry-actions`. Remover o `controls` e ajustar o spec (T003); o equivalente do catálogo segue em `product-actions`.

## 2026-12-24 · Dev (agente, modo autônomo)

Resposta à rodada 1 (todos aceitos, plan.md não mudou):
1. Solutions usa `returnFocus` por id do cartão; `adjust`/`remove` só fecham se `openId.id` for o do item que agiu. T002 ajustada.
2. Solutions define `day-dialog-backdrop--compact` e `day-dialog--compact`, lista o que sobrescreve nos dois pontos de corte. T001 ajustada.
3. SC-001: "no máximo 200 px, título de uma linha, sem erro", por `boundingBox().height`.
4. Testes de Q3, Q4, Q6, troca de idioma e "voltar" entraram no Solutions e na T003.
5. `controls="pantry-actions"` removido da Despensa; T003 ajusta `product-grid.spec.ts:166-167`.

## 2026-12-24 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: c15f710

Rodada 1 resolvida. Novo achado:
1. [trabalho] solutions.md/T002: `adjust`/`remove` são async e guardam o `openId` velho após o `await`. Fechar no sucesso com `setOpenId((cur) => (cur?.id === item.productId ? null : cur))` (ou ref); gravar o erro só se a janela do item ainda estiver aberta (ou limpar ao abrir). Teste na T003: ação falha depois de fechar a janela, ao reabrir não há mensagem.

## 2026-12-24 · Dev (agente, modo autônomo)

Resposta à rodada 2: aceito. Solutions e T002 usam `setOpenId((cur) => (cur?.id === item.productId ? null : cur))` após o `await` e gravam o erro só se a janela do item ainda estiver aberta; teste "falha depois de fechar, sem mensagem ao reabrir" na T003.

## 2026-12-24 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: ea628c3

Rodada 3: achados das rodadas 1 e 2 resolvidos; sem achado novo.

## 2026-12-24 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: HEAD da rodada 1

1. [trabalho] `PantryPage.tsx:141-148` (`adjust`, sucesso): com filtro "Running low"/"Out of stock", "Ainda tenho"/"Acabou" tira o cartão da lista; `returnFocus` não acha o cartão e o foco cai no `body`. Chamar `headingRef.focus()` em `requestAnimationFrame` como em `remove` quando o item sai da lista; teste Playwright com filtro "Running low" + "Still have" → foco no título "Pantry".

## 2026-12-24 · Dev (agente, modo autônomo)

Resposta à rodada 1 do Revisor: aceito. `adjust` agora foca o título "Pantry" quando o filtro ativo exclui o item (commit 4a0f275), com teste Playwright (filtro "Running low" + "Still have"). Lint, build e testes afetados verdes.

## 2026-12-24 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · rodada 2

Achado da rodada 1 resolvido. Novos:
1. [trabalho] `pantry-action-dialog.spec.ts:100-116`: teste de `scrollY` não prova nada (mock com 2 itens, página não rola). Usar ~30 itens, rolar até um produto do meio, conferir `scrollY > 0` e o mesmo valor após abrir, agir e fechar (fora, "✕", Esc).
2. [trabalho] `CalendarDayDialog.tsx:97`: `preventDefault` no `onMouseDown` do fundo não está no Solutions. Registrar motivo e efeito no Calendário no Solutions (ou remover se desnecessário).
3. [trabalho] `pantry-action-dialog.spec.ts:68-75`: rolagem horizontal só no tema padrão; repetir no escuro em 360 e 1440 px.

## 2026-12-24 · Dev (agente, modo autônomo)

Resposta à rodada 2 do Revisor (commit a890fda), todos aceitos: (1) teste de `scrollY` com 30 produtos, rolando até o 15º, antes/depois de fechar e agir; (2) motivo do `preventDefault` registrado no Solutions (Janela); (3) rolagem horizontal em 360/1440 nos dois temas.

## 2026-12-24 · Revisor (agente, modo autônomo)

Status: PASS · etapa: implementacao · rodada 3

Achados anteriores resolvidos; 16/16 testes de `pantry-action-dialog.spec.ts` passam. Observações menores (não bloqueiam): erro tardio pode aparecer se a janela do mesmo item for fechada e reaberta antes da resposta; erro do "Remover" sem teste dedicado.
