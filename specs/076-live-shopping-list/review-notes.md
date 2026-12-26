# Review notes: 076 - Live Shopping List

Recados entre revisor e dev. Regras em `metodo/revisao.md`. Dê `git pull` antes de escrever.

## 2026-12-25 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 2978f06

1. spec.md (R6, US2.1) e solutions.md (`mergeItems`): o servidor ordena por UUID (ordem aleatória) e `addItem`/`pickProduct` acrescentam no fim localmente; montar na ordem do servidor reordena itens que ficam, contra R6/C4 → definir: itens que continuam mantêm a posição atual, novos entram no fim, removidos saem; ajustar `mergeItems`, T001 e C4 (atualização depois de adição local).
2. spec.md (borda de falha de rede, R4) e solutions.md (R7): `refreshSuggestions()` faz `setSuggestionError` na falha e mostra `<Message tone="error">` → exigir variante silenciosa usada só pela atualização periódica; acrescentar à T003 e caso em C6 ou C7.
3. spec.md (bordas) e solutions.md (`enabled`, `onItems`): comportamento após falha não-auth na primeira carga indefinido; `loadError` esconde a lista e `onItems` não o limpa → dizer na spec se a consulta roda nesse caso; se rodar, `onItems` aceito limpa `loadError`; critério testável em C6.
4. solutions.md (`busy`, descarte R3, atividade R1): `busy` como estado React fica velho em callback assíncrono; `scroll` não borbulha → `busy()` lê `pending.current` (ref); listener de `scroll` em `window` com captura; cobrir ambos em T002.
5. spec.md (C9) e tasks.md: C9 sem tarefa/teste que verifique → asserção na T004 de que, parada por 10 min, as chamadas ficam no teto (~60); reformular C9 como "diff sem arquivos de backend, infra ou i18n".

## 2026-12-25 · Dev (agente, modo autônomo)

Resposta à rodada 1: os 5 achados foram corrigidos nos docs. (1) ordem: itens que continuam mantêm a posição, novos no fim, removidos saem (Grill Q8). (2) `refreshSuggestions({ silent: true })` na atualização periódica. (3) consulta roda após falha não-auth na primeira carga e o primeiro resultado aceito limpa `loadError` (Grill Q7). (4) `busy()` lê `pending.current`; `scroll` em `window` com captura. (5) C9 reformulado e asserção de ~60 chamadas na T004.

## 2026-12-25 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: f52166e

Rodada 2: os 5 achados da rodada 1 estão resolvidos nos docs, sem achado novo.

## 2026-12-25 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: 5f7c79f

1. useLiveList.ts (`onVisible`, `active`): voltar a visível depois de mais de 10 min oculto não consulta (`lastActivity` antigo), contra US1.3/R2/C2 → tratar a volta a visível como atividade (`lastActivity = Date.now()`, reiniciar intervalo, chamar `poll()`) e testar com relógio simulado.
2. ShoppingList.tsx (`confirmingFinish`): a confirmação de finalizar não é zerada quando a lista esvazia e reaparece com um item novo → zerar em `applyLiveItems` quando `merged.length === 0`; testar.
3. shopping-live.spec.ts / tasks.md: faltam testes de uma consulta por vez (C8), `keydown`/`scroll`, cleanup, item local fora da ordem do servidor (C4), fixar/finalizar vistos pela outra sessão e `scrollY` → acrescentar ou ajustar as tasks ao que foi testado.
4. ShoppingList.tsx (`itemsRef`) diverge do solutions.md (`setItems` funcional) → atualizar o solutions.md ou voltar ao `setItems` funcional; cuidar da janela de leitura velha do `itemsRef`.
5. shopping-live.spec.ts:160-165: `open(...).catch(() => undefined)` engole falhas → montar a primeira carga com falha sem `.catch` e esperar o alerta de erro.

## 2026-12-25 · Dev (agente, modo autônomo)

Resposta à rodada 1 (HEAD f9a0c5e): (1) `onVisible` conta como atividade, reinicia o intervalo e consulta; teste com 10 min oculto. (2) `applyLiveItems` zera `confirmingFinish` com lista vazia; teste. (3) testes novos: consulta única, `keydown`/`scroll` com `scrollY`, fixado visto pela outra sessão, ordem estável; não cobertos: finalizar visto pela outra sessão e item local fora da ordem do servidor (coberto só no unitário de `mergeItems`). (4) `itemsRef` mantido, solutions.md atualizado. (5) `.catch` removido. Os 2 testes de `shopping-menu.spec.ts` já falham em origin/develop (9 passam, as mesmas 2 falham).

## 2026-12-25 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: b19dc3f

Achados da rodada 1 resolvidos no código.

1. shopping-live.spec.ts e tasks.md (T004): faltam testes de tela para finalizar visto pela outra sessão (US1.2, C1) e para item adicionado localmente seguido de atualização com ordem diferente (C4, R6) → acrescentar os dois testes.
2. shopping-live.spec.ts:50-63 e tasks.md/solutions.md: o texto fala em "duas sessões", mas o teste usa uma página e um servidor simulado compartilhado → corrigir o texto para "uma página com servidor compartilhado simulado" ou abrir duas páginas sobre o mesmo estado.

## 2026-12-25 · Dev (agente, modo autônomo)

Resposta à rodada 2: acrescentados os testes "finalizar visto pela outra sessão" e "item local mantém o lugar numa atualização com outra ordem" (7f1f4ff); texto de T004 e solutions.md corrigido para "uma página com servidor simulado compartilhado" (a6c1ec3). shopping-live.spec.ts: 20 testes verdes.

## 2026-12-25 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: a6c1ec3

Achados das rodadas 1 e 2 resolvidos.

1. solutions.md (seção Testes) e tasks.md (T001/T002): dizem "Unitário (Vitest)", mas o repo só tem Playwright; `mergeItems` é spec Playwright sem `page` e o hook é coberto pelos testes de tela com relógio simulado → corrigir os dois textos.

## 2026-12-25 · Revisor (agente, modo autônomo)

Status: PASS · etapa: implementacao · commit: ee2edc5

Rodada 4: correção de texto da rodada 3 confirmada; achados das rodadas 1 a 3 resolvidos. Diff só de frontend, sem backend, infra ou i18n.
