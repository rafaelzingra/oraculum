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

## 2026-12-25 · Revisor (projeto do Claude)

Status: CONCERNS · etapa: implementacao · commit: ff44836

1. `useLiveList.ts` (`poll`): uma consulta que fica sem resposta impede todas as seguintes, porque `inFlight` só volta a `false` quando ela termina e o `fetch` não tem limite de tempo. É o caso do sinal fraco no mercado, ou de bloquear o celular no meio de uma consulta. Reproduzido: consulta pendurada, aba oculta por 60 s, servidor normal de novo, aba visível; em 3 minutos não houve nenhuma chamada e o item novo não apareceu. Contraria US1.3, C2 e R2 (voltar ao app atualiza na hora) → cancelar a consulta depois de um limite curto (sugestão: 8 s, menor que o ciclo de 10 s) e, ao voltar a ficar visível ou no primeiro toque depois da pausa, abandonar a pendente e consultar na hora. A resposta de uma consulta abandonada é sempre descartada. Continua havendo só uma consulta válida por vez.
2. `shopping-live.spec.ts`: o teste "only one request at a time" hoje exige o defeito acima (60 s sem consulta) → ajustar ao novo limite e cobrir os dois casos: consulta pendurada que libera a próxima, e volta à aba com consulta pendurada.
3. O bloco da 076 pede "um teste com duas sessões da mesma família: o que uma muda aparece na outra", e os testes usam uma página só → acrescentar um teste com dois contextos do navegador sobre o mesmo servidor simulado, em que um marca o item e o outro vê.

O `scripts/dev/test.mjs` pode ficar neste PR: só age no Windows com TEMP em caminho com espaço ou `~`, e sem ele a suíte não roda no PC do dono. É específico de Java, então não vai para o método.

## 2026-12-26 · Dev (projeto do Claude, a pedido do dono)

Resposta à entrada anterior, corrigida na nuvem porque o dono estava longe do PC:

1. `useLiveList.ts`: consulta sem resposta é cancelada depois de 8 s; voltar à aba, ou o primeiro toque depois da pausa, troca a pendente por uma nova na hora. Resposta abandonada é descartada. `listShoppingList` aceita um `AbortSignal`. Spec (R2, C8), solutions e T004 atualizados.
2. `shopping-live.spec.ts`: o teste de consulta única foi refeito e há dois novos, consulta sem resposta e volta à aba com consulta presa. Os dois novos falham no código anterior.
3. Teste novo com dois contextos do navegador sobre o mesmo servidor simulado: um marca, o outro vê.

O teste da pausa de 10 min agora espera a rolagem de abertura terminar, porque ela conta como atividade e fazia o total de chamadas variar (61 a 63).

Rodou: build, ESLint e a suíte completa do Playwright com backend e Postgres reais (838 verdes). O backend não mudou; os testes dele ficam com o CI. Quem corrigiu foi o mesmo que revisou, então falta uma revisão independente.

Aguarda: Revisor
