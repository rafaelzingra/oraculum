# Review notes: 064 Recurring Product Suggestions

Recados entre revisor e dev (regra em `docs/workflow.md`, Paradas para revisão). Entradas datadas e assinadas; `git pull` antes de escrever.

## 2026-12-23 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: 90a9fea

Rodada 1. Sem achados. Dois pontos para o implementador (não são achados):

1. O upsert de `saveDismissal` precisa atualizar também `dismissed_at` no `ON CONFLICT`; senão a dispensa repetida fica com o horário antigo.
2. `pantry_adjustment.adjusted_on` guarda só a data: "ainda tenho" no mesmo dia da finalização não segura a sugestão (comportamento conservador, já nos Edge Cases do spec).
