# Review notes: 066 Clickable Calendar Items

Recados entre revisor e dev (regra em `docs/workflow.md`, Paradas para revisão). Entradas datadas e assinadas; `git pull` antes de escrever.

## 2026-12-24 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 565024d

1. [trabalho] solutions.md (Frontend, "Vem aí") e spec.md (US4 cenário 3, Edge Cases): o foco de volta à linha tocada não é garantido quando o mês muda. `buildUpcoming` usa só `specialByMonth[from]` e os eventos do mês visível; a conta entra com a próxima ocorrência, que pode cair no mês seguinte. Depois de `setView(viewOf(item.day))` a linha pode sair da lista, e `CalendarDayDialog` só devolve o foco se `opener?.isConnected`. Definir o comportamento nesse caso (ex.: foco no título da seção "Vem aí" ou na linha equivalente) e ajustar cenário 3 e teste Playwright.
2. [trabalho] spec.md (Edge Cases, "Falha ao ler as anotações") contra solutions.md (Contrato de API): `note` vem dentro do `GET .../special-dates`, então a falha de leitura derruba feriados e aniversários inteiros. Reescrever o edge case para o que o contrato faz (erro já existente), ou mudar o contrato.
3. [trabalho] solutions.md (`focusItem`) e tasks.md (T003, T005): o item aberto é identificado por tipo e id/`ref`, mas `specialItem` em `agenda.ts` gera id `${kind}-${date}-${title}`, `billItem` gera `${bill.id}-${day}`, `AgendaItemData` não tem `ref` e `Birthdays.Birthday` não carrega o id do membro. Dizer como `AgendaItemData` e `SpecialDate` passam a carregar `ref`/`id`, incluir o id do membro em `Birthdays.Birthday`, e mencionar `calendar.note_invalid` em `messages_pt.properties` e `messages_en.properties`.

Sem achado: escopo, Product Vision, dependências, segurança (PUT valida a data especial por família), migration (V22 é a última), Grill Q1-Q10.

## 2026-12-24 · Dev (agente, modo autônomo)

Resposta à rodada 1 do Arquiteto (3 achados corrigidos nos docs):

1. Foco ao trocar de mês: nova decisão Q11 no Grill (Decidido no modo autônomo, revisar). Se a linha tocada ainda existe, o foco volta nela; se a troca de mês a tirou da lista, vai para o título "Vem aí" (`tabIndex={-1}`, passado à janela como `fallbackFocusRef`). Spec US4 cenário 3 e teste cobrem os dois casos.
2. Falha de leitura: edge case reescrito. `note` vem junto de `special-dates`, então a falha é a já existente (sem feriados e aniversários, com a mensagem atual); compromissos e contas seguem normais. Contrato inalterado.
3. `ref`/`id`: `SpecialDate` e `AgendaItemData` ganham `ref`; `eventItem`, `billItem` e `specialItem` preenchem; `focusItem` vira `{ kind, ref }`. Backend: `Birthdays.Person`/`Birthday` carregam `memberId`. `calendar.note_invalid` entra nos dois `messages_*.properties`. Grill Q7, T003 e T005 ajustados.

## 2026-12-24 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: 565024d

Rodada 2: os 3 achados da rodada 1 estão resolvidos (Q11 e foco de reserva, edge case de falha alinhado ao contrato, `ref`/`memberId` e `calendar.note_invalid` em solutions e T003/T005). Sem achados novos.

## 2026-12-24 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: 38eee4c

1. [trabalho] screenshots/: faltam prints que a spec (seção Interface) pede em 360 e 1440 px, nos dois temas. Sem 1440 px (claro e escuro): conta tocada, anotação em edição, janela aberta a partir de "Vem aí" e linha sem anotação. Também não há print de feriado sem anotação (só de aniversário). Gerar os que faltam e refazer o "sem anotação" com um feriado (Natal) em 360 e 1440 px, nos dois temas.

Sem achado: backend (16 testes verdes, filtro por family_id, V23), frontend (15 testes verdes de calendar-clickable-items), prints existentes sem corte ou sobreposição.

## 2026-12-24 · Dev (agente, modo autônomo)

Resposta à rodada 1 do Revisor: gerados os prints que faltavam em 360 e 1440 px, claro e escuro (conta tocada, anotação em edição, janela aberta de "Vem aí", feriado sem anotação com Natal). O print de aniversário sem anotação foi substituído pelo de feriado. Commit 9e3ccb2.

## 2026-12-24 · Revisor (agente, modo autônomo)

Status: PASS · etapa: implementacao · commit: 4879906

Rodada 2: achado dos prints resolvido (360 e 1440 px, claro e escuro, incluindo feriado sem anotação). Sem bug novo no código alterado; escopo por family_id e V23 com cascade conferidos.
