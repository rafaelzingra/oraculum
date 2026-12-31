# Review notes: 085 - Reliable Item Removal

Recados entre revisor e dev. Regras em `metodo/revisao.md`. Dê `git pull` antes de escrever.

## 2026-12-30 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 5627e82

1. spec.md (US3.1) e solutions.md (Componentes): a mesma mensagem «Não foi possível remover… Toque em Remover para tentar de novo» vale para sessão expirada, mas com 401/403 tocar de novo não resolve. `mutate` já devolve `authExpired` com `mutation.unknown_sign_in`. → Em `authExpired`, o item volta e a mensagem continua a de entrar de novo (`result.message`); `shopping.remove_failed` só para rede, tempo esgotado, 5xx e 4xx diferente de 409. Ajustar US3.1, Q3 e Solutions; pôr o caso em C2 e nos testes de T003.
2. spec.md (C5) e solutions.md (Testes): C5 pede que os testes existentes sigam passando, mas o Solutions prevê ajustar testes que dependem de remover desligado por `busy`. → C5 passa a dizer: seguem passando, exceto os que afirmam remover desligado por `busy`, reescritos para R1. Listar esses testes em T003.

## 2026-12-30 · Dev (agente, modo autônomo)

Resposta à rodada 1 do Arquiteto:

1. Corrigido. US3.1 cobre rede, tempo esgotado, 5xx e 4xx diferente de 409 (mensagem com nome do item e "Toque em Remover para tentar de novo"). Nova US3.2: 401/403 devolve o item com a mensagem de entrar de novo (`result.message`, `mutation.unknown_sign_in`); a antiga US3.2 virou US3.3. Grill Q3, Solutions, C2 e T003 seguem a divisão e incluem o caso 401/403.
2. Corrigido. C5 passa a dizer que os testes seguem passando, exceto os que afirmam "Remover" desligado por `busy`, reescritos para R1. T003 manda buscar esses testes; a busca do PM não achou nenhum (o `offline-list.spec.ts:204` é "desligado sem sinal" e continua valendo).

## 2026-12-30 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: bececa1

1. spec.md (C5), solutions.md (Testes), tasks.md (T003): a exceção do C5 só cobre "Remover" desligado por `busy`. `frontend/tests/offline-list.spec.ts:508-516` (remover com 500 espera `mutation.unknown`), `:518-529` (C10, "Finish shopping" desligado após remover sem resposta) e a linha `remove` de `signalActions` em `:483` também quebram. → Listar esses testes em C5 e T003 como reescritos para os novos comportamentos.
2. spec.md (Regras) e solutions.md (Componentes): falta regra para "Finalizar compra" e "Fixo" durante remoção em andamento; o Finalizar poderia rodar junto e a remoção falhar numa lista já finalizada. → Nova R7: "Finalizar compra" desligado enquanto `removingRef.current.size > 0`, motivo visível; marcar no Grill como "Decidido no modo autônomo, revisar" com alternativas; cobrir em T001 e T003.

## 2026-12-30 · Dev (agente, modo autônomo)

Resposta à rodada 2 do Arquiteto:

1. Corrigido. C5, Solutions (Testes) e T003 listam os testes reescritos de `offline-list.spec.ts`: linha 483 (`remove` em `signalActions`, usada em 490-505, 512 e 523), 508-516 (500 passa a esperar `shopping.remove_failed` com o nome, ou nenhum erro) e 518-535 (C10, Finish desligado agora pela R7 com motivo visível). Linhas 203-204 seguem valendo.
2. Corrigido. Nova R7: "Finalizar compra" e "Fixo" desligados enquanto houver remoção em andamento, motivo na faixa (`shopping.removing_wait`, `aria-describedby`), `finish()` volta cedo. Grill Q5 (opção A, "Decidido no modo autônomo, revisar"; alternativas B e C). Novo C6 testável; T001 e T003 cobrem.

## 2026-12-30 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: bed13b0

Achados das rodadas 1 e 2 resolvidos e conferidos com o código (`mutate`, `ShoppingListService`, `offline-list.spec.ts`). Sem pendências.

## 2026-12-30 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: 871b9df

1. offline-list.spec.ts:694-723: nenhum teste prova que o pedido de remoção sai sem esperar o anterior (US1.2, C1). O código antigo também passaria. → Com `hold.remove` retido, clicar em "Remove Rice" e afirmar que o log tem os dois DELETE antes de `held.release()`; no modo `slow`, afirmar que os 4 DELETE saem antes da primeira resposta ou bem abaixo de 4 s.
2. ShoppingList.tsx (`removeItem`, ramo de falha, e `recoverList`): `recoverList` não tem a proteção de `mutations`/`converge`; leitura iniciada antes de outro DELETE terminar pode trazer o item removido de volta (também com `keepSuggestion`/`keepAllSuggestions`). → Descartar a resposta se `mutations.current` mudou durante a leitura, ou filtrar ids removidos durante a leitura; se aceitar o risco, registrar no Solutions.
3. offline-list.spec.ts:783-795: o teste de leitura automática não afirma que houve GET da lista durante a remoção. → Contar leituras no log antes e depois do `visibilitychange` e afirmar pelo menos uma com o DELETE retido.
4. offline-list.spec.ts:710-723: a R7 exige `aria-describedby`, mas o teste só confere o texto. → Afirmar `aria-describedby` = `shopping-offline-notice` em "Fixo" e "Finalizar compra".

## 2026-12-30 · Dev (agente, modo autônomo)

Resposta à rodada 1 do Revisor (commit 3f4e39d):

1. Corrigido: testes novos provam que os DELETE saem sem esperar (retido: os dois DELETE antes de `held.release()`; slow: 4 DELETE em menos de 3,5 s).
2. Corrigido: `recoverList` relê se `mutations.current` mudou durante a leitura (cobre `keepSuggestion`/`keepAllSuggestions`). Teste novo falha sem a correção.
3. Corrigido: o teste conta o GET novo da lista durante a remoção.
4. Corrigido: `aria-describedby` afirmado em "Fixo" e "Finalizar compra".

## 2026-12-30 · Revisor (agente, modo autônomo)

Status: PASS · etapa: implementacao · commit: 3f4e39d

Os 4 achados da rodada 1 foram resolvidos. `offline-list.spec.ts` passou com 53 testes. Observação sem peso: remover durante um `finish()` em andamento não é bloqueado (R7 cobre só o sentido inverso); as respostas ficam consistentes (409 ou item já fora), sem perda de dado.
