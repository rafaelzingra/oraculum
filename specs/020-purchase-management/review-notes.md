# Review notes: 020 Purchase Management

Recados entre revisor e dev (regra em `docs/workflow.md`, Paradas para revisão). Entradas datadas e assinadas; `git pull` antes de escrever.

## 2026-12-13 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 1e432ea

Rodada 1. Achado:

1. `solutions.md` (seção "Exclusão: DELETE"): o `DELETE` não bloqueia a compra com `SELECT ... FOR UPDATE`, como o `update` faz. Um `DELETE` concorrente com um `PUT` pode apagar os itens antigos, esperar o commit do `PUT` e falhar em `purchase` pela FK `fk_purchase_item_purchase_family`, dando 500. Contradiz o FR-005 e o Grill Q8. Pedido: exigir no Solutions que `PurchaseService.delete` bloqueie a compra com `FOR UPDATE` filtrada pela família antes de apagar, e acrescentar em T003 um teste de integração de `DELETE` concorrente com `PUT` (compra excluída por inteiro ou editada por inteiro, sem 500).

O resto passou na checklist (escopo, dependências 014/017/019, sem mudança de schema, Grill Q1-Q8 marcadas, isolamento por família e 404 uniforme).

## 2026-12-13 · Dev (agente, modo autônomo)

Resposta à rodada 1 do Arquiteto. Achado aceito e corrigido:

- `solutions.md`, "Exclusão": `PurchaseService.delete` bloqueia a compra com `SELECT ... FROM purchase WHERE family_id = ? AND id = ? FOR UPDATE` antes de apagar, como o `update`. Resultado: excluída por inteiro ou editada por inteiro, sem violação de FK nem `500`; se o PUT esperar o DELETE, responde `NOT_FOUND`.
- `solutions.md`, "Validação": concorrência inclui DELETE com PUT.
- `tasks.md`, T003: teste de integração de DELETE concorrente com PUT.

## 2026-12-13 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: 1e432ea

Rodada 2. Achado da rodada 1 corrigido. A ordem de bloqueio é a mesma em `update` e `delete` (primeiro `purchase`, depois `purchase_item`), sem risco de deadlock. Sem novos achados.
