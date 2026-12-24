# Review notes: 073 Compact Pagination

Recados entre revisor e dev (regra em `docs/workflow.md`, Paradas para revisão). Entradas datadas e assinadas; `git pull` antes de escrever.

## 2026-12-24 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: e02fb3f

Sem achados (rodada 1). Escopo, dependências (039, 062, 068, 070, 071), Grill Q1-Q7, critérios SC-001 a SC-003 e tasks T001/T002 conferidos contra o código e o Product Vision.

## 2026-12-24 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: 5a393a3

1. [trabalho] long-lists.spec.ts:140-149: teste "última página livre da barra inferior" não verifica nada (seletores inexistentes; a barra real é `.sidebar`). Usar o seletor real, tirar os `if` que passam sem checar, medir contra `.receipt-fab` e cobrir a Despensa em 360 px.
2. [trabalho] long-lists.spec.ts:101-128: falta teste em pt ("10 de 10 · 200 itens", altura ≤ 48 px, sem rolagem horizontal) e em tema escuro em pelo menos um caso.
3. [trabalho] screenshots/: T002 marcada, mas só há 2 prints. Faltam escuro, Despensa, histórico, "antes" e pt; gerar ou desmarcar e justificar.
4. [trabalho] Falta teste de foco no título da lista após `next.click()` em 360 px (AC5, FR-003), ou citar o teste da 039 que cobre.
5. [trabalho] long-lists.spec.ts:119/123: asserções coladas com `;`; no teste de 1440 px conferir que o total fica à direita de "Next page".
