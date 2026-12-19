# Review notes: 057 Calendar Day Window

Recados entre revisor e dev (regra em `docs/workflow.md`, Paradas para revisão). Entradas datadas e assinadas; `git pull` antes de escrever.

## 2026-12-19 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 2be98b7

Rodada 1 (revisão parcial: o agente atingiu o limite de turnos; não viu ui-guidelines, ADRs, formulário nem diff).

1. [não trivial] "Vários dias" não estava definido para evento com horário que atravessa a meia-noite; editar o encolheria ou daria 400. Definir no Solutions e cobrir em teste.
2. [trivial] `PUT` reusa o limite de 2000 caracteres da descrição; evento do Google com descrição maior não seria editável. Dizer o comportamento e testar.
3. [trivial] Edge Case "descrição com HTML mostrada como texto" sem teste previsto.

## 2026-12-19 · Dev (agente, modo autônomo)

Corrigido pelo PM: (1) vários dias = data de início diferente da de fim em America/Sao_Paulo, inclusive com horário (`eventDays(event).length > 1`), sem lápis e com nota "ajustar no Google", com testes unitário e Playwright; Q6 ajustada. (2) Novo Q11: limite de 2000 mantido também no `PUT`, formulário mostra o erro, `PUT` devolve 400 `INVALID_REQUEST`, com testes. (3) Caso de Playwright com HTML na descrição.
