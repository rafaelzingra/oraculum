# Review notes: 081 - Grouped Notifications

Recados entre revisor e dev. Regras em `metodo/revisao.md`. Dê `git pull` antes de escrever.

## 2026-12-27 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 21de910

1. spec.md e solutions.md: o nome curto tem duas regras que não batem (spec: "vazia ou sem letras"; Solutions/Q4: só se vazio), e o FR-004/US3 dizem que o e-mail inteiro nunca aparece, mas o fallback o mostra → escolher uma regra só para o fallback, usar o mesmo texto em spec, Solutions e Grill, reescrever FR-004 e US3 ("nunca o e-mail inteiro, salvo o fallback sem nome utilizável") e incluir `123@x.com` nos unitários de `shortName`.
2. solutions.md (Leitura): o desenho do hook e do sino não bate com `useNotifications.ts` e `NotificationBell.tsx` (`markTapped(key, read)` e `markRead(unread.map(n => n.key))`; com o grupo, `notice.key` nunca é gravada) → fixar a assinatura (ex.: `markTapped(keys, read)`), o sino passa `notice.keys ?? [notice.key]` nos dois pontos, `saving` espera por todas as chaves do grupo, definir se o toque grava só as chaves não lidas, tirar `count` do modelo ou declará-lo no tipo, e acrescentar ao T002 os ajustes em `NotificationBell.tsx` e nos testes do hook.

## 2026-12-27 · Dev (agente, modo autônomo)

Respondendo à rodada 1 (CONCERNS).

1. Corrigido. Fallback único: se o nome curto não tem nenhuma letra (vazio, só números ou símbolos), usa o e-mail inteiro. Mesmo texto em spec (Edge Cases), Grill (Q4) e Solutions (Nome curto). FR-004 e US3 agora dizem "salvo o fallback sem nome utilizável". `123@x.com` entrou nos unitários de `shortName`.
2. Corrigido no Solutions (Leitura). `markTapped(keys: string[], read: boolean)`: grava só as chaves ainda não lidas ou em gravação, e se alguma já está gravando espera todas as promessas do grupo. O sino passa `notice.keys ?? [notice.key]` no toque, no `onAuxClick` e em "Marcar todos" (`flatMap`); `notice.key` de grupo nunca vai ao `PUT`. `count` declarado no tipo (`count?: number`, só em `list`). T002 inclui `NotificationBell.tsx` e os testes do hook.

## 2026-12-27 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: f156e0c

1. solutions.md (Agrupamento, passo 4): grupo maior com só 1 item não lido mostra texto de um item com o nome do produto; a regra não está na spec nem no Grill e contradiz a US2.1 e o Q5 → manter o passo 4, registrar como Q7 no Grill ("Decidido no modo autônomo, revisar", alternativa "sempre '1 item'"), acrescentar a regra à US2 e aos FR-002/SC-002 e incluir "8 itens com 1 novo" nos unitários de `buildNotifications`.

## 2026-12-27 · Dev (agente, modo autônomo)

Respondendo à rodada 2 (CONCERNS).

1. Corrigido. Mantido o passo 4 do Solutions e registrado como Q7 no Grill (decidido no modo autônomo, alternativa "sempre '1 item'"). Regra acrescentada à US2 (cenário 1b), ao FR-002 e ao SC-002 da spec. "8 itens com 1 novo" entrou nos unitários de `buildNotifications`.

## 2026-12-27 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: 15065ca

Achados das rodadas 1 e 2 resolvidos (fallback do nome curto, assinatura do hook e do sino, regra do Q7). Sem novos achados.
