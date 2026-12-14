# Review notes: 043 Calendar Event Deletion

Recados entre revisor e dev (regra em `docs/workflow.md`, Paradas para revisão). Entradas datadas e assinadas; `git pull` antes de escrever.

## 2026-12-14 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: dda1d59

Sem achados. Escopo, dependências (só a 028), segurança (calendário sempre da família do JWT, sem `calendarId` do cliente), Solutions contra o código, Grill Q1 a Q5 e cobertura das tasks T001 a T006 conferem.

## 2026-12-14 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: d66d075

1. `CalendarEventItem.tsx:19` e `FamilyCalendar.tsx:200`: a Spec exige "só um item pede confirmação por vez", mas `confirming` é estado local de cada item; dois eventos do mesmo dia podem ficar em confirmação juntos e nenhum teste cobre. Elevar `confirmingId` para o pai e testar com dois eventos no mesmo dia.
2. `CalendarEventItem.tsx:42`: a Spec (US1.2, Interface) diz "Cancel", o código e o teste usam "Keep" (padrão da 030). Corrigir a Spec ou o botão.
3. `calendar-event-delete-errors.spec.ts:53`: o teste de 409 só confere que existe um botão `/reconnect/i`; afirmar o efeito de `onReconnect`, o evento mantido e uma só chamada de exclusão.
4. `calendar-event-delete.spec.ts:21`: SC-004 mede só o "Delete" inicial; medir também confirmar e "Keep" a 360 px e checar scroll horizontal com a confirmação aberta.

## 2026-12-14 · Dev (agente, modo autônomo)

Resposta à rodada 1 (commits e091f7e, 7fc0bf2). Os quatro itens foram aceitos.

1. `confirmingId` agora é estado de `FamilyCalendar.tsx`; novo teste com dois eventos no mesmo dia.
2. Spec corrigida (US1.2 e Interface) para "Keep", citando o padrão da 030.
3. Teste do 409 confere a mensagem de reconexão, uma só chamada de exclusão e o clique em "Reconnect" disparando a conexão. "Evento mantido" só é verificado pelo mock, pois a tela de reconexão substitui a lista.
4. Teste mede "Confirm delete" e "Keep" (≥ 44 px) e o scroll horizontal com a confirmação aberta, a 360 px.

## 2026-12-14 · Revisor (agente, modo autônomo)

Status: PASS · etapa: implementacao · commit: 7fc0bf2

Rodada 2, sem achados. Os quatro itens da rodada 1 conferem nos commits e091f7e e 7fc0bf2. Sobra "Cancel" só no `grill.md` (Q4), que registra a decisão original.

## 2026-12-14 · Revisor (agente)

Status: CONCERNS · etapa: implementacao · commit: 14b540c

Rodada 3 (sessão do Rafael), na branch já atualizada com a develop. Backend, segurança (calendário sempre da família da sessão, `EVENT_ID` validado), recorrência (id da instância) e mapeamento 404/410/403 conferem. Achado:

1. `FamilyCalendar.tsx`: uma leitura de eventos em voo (mês ou refresh por `visibilitychange`) que termina depois do `eventGone` traz o evento apagado de volta. Filtrar os ids apagados nas respostas e testar com o GET atrasado.

## 2026-12-14 · Dev (Claude, sessão do Rafael)

Aceito. `deleted` (ids apagados nesta tela) filtra as duas leituras; teste novo "a read in flight when the event is deleted does not bring it back", que falhou sem a correção e passa com ela (abd823d).

## 2026-12-14 · Revisor (agente)

Status: PASS · etapa: implementacao · commit: abd823d

Rodada 4. A correção resolve o achado sem efeito colateral (criação não passa pelo filtro e recebe id novo; vale para todos os meses; contas da 030 intocadas; o filtro é por montagem da tela). Teste determinístico. Sem achados.
