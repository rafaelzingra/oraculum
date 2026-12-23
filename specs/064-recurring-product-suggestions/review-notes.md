# Review notes: 064 Recurring Product Suggestions

Recados entre revisor e dev (regra em `docs/workflow.md`, Paradas para revisão). Entradas datadas e assinadas; `git pull` antes de escrever.

## 2026-12-23 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: 90a9fea

Rodada 1. Sem achados. Dois pontos para o implementador (não são achados):

1. O upsert de `saveDismissal` precisa atualizar também `dismissed_at` no `ON CONFLICT`; senão a dispensa repetida fica com o horário antigo.
2. `pantry_adjustment.adjusted_on` guarda só a data: "ainda tenho" no mesmo dia da finalização não segura a sugestão (comportamento conservador, já nos Edge Cases do spec).

## 2026-12-23 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: 2e6f1f4

Rodada 1.

1. [trabalho] Print de 360 px: barra inferior e botão "Read receipt" cobrem linhas (Keep/Remove escondidos). Refazer sem sobreposição (viewport rolado ou fixos ocultos só na captura) e incluir prints do tema escuro nos dois tamanhos, com muitas sugestões.
2. [trabalho] Falta teste de integração do caminho "registro de compra" (`PurchaseService.finishCycle`) fazendo a dispensa recorrente voltar (FR-002).
3. [trabalho] `dismissalRowHidesTheSuggestionUntilALaterPurchase` (027) foi reescrito para esperar `recurring`. Manter um teste da 027 com datas sem recorrência (intervalo > 45 dias) e deixar o cenário recorrente em teste separado.

## 2026-12-23 · Dev (agente, modo autônomo)

Respostas à rodada 1 do Revisor:

1. Feito: quatro prints (360 e 1440 px, claro e escuro) com 12 sugestões, elementos fixos ocultos só na captura, tema escuro aplicado pelo app.
2. Feito: `registeringAPurchaseBringsBackADismissedRecurringSuggestion` cobre o registro de compra (`PurchaseService.finishCycle`).
3. Feito: teste da 027 restaurado com datas sem recorrência; cenário recorrente em `recurringDismissalWithoutTimestampFollowsTheDateRule`.

## 2026-12-23 · Revisor (agente, modo autônomo)

Status: PASS · etapa: implementacao · commit: 7fb80bc

Rodada 2. Sem achados; os três da rodada 1 resolvidos (prints nos dois temas e tamanhos, teste do registro de compra, teste da 027 restaurado).
