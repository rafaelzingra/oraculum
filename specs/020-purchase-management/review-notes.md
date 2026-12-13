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

## 2026-12-13 · Revisor (agente, modo autônomo)

Status: FAIL · etapa: implementacao · commit: 57123d4

Rodada 1. O dev ficou sem Bash (BLOQUEIO de ambiente): só T001-T003 do backend foram escritos, num commit `wip`, sem gates. Achados:

1. Frontend (T004-T007) não feito: US1, US2 e US3 na interface, Playwright em 360 px e validação com backend real não existem. SC-005, FR-008 na interface, FR-010 e os cenários da US2 e US3 não são atendidos.
2. `PurchaseIntegrationTest.java:188`: `editsPurchaseAtomicallyKeepingAccessKeyAndUsingCurrentUnit` falha no setup, porque o INSERT usa a unidade `'kg'`, que viola `ck_purchase_item_unit`. As asserções de PUT nunca rodaram. Usar uma unidade válida diferente da do produto (`litro`), por exemplo `unidade`, confirmando no schema.
3. Faltam testes exigidos: duas edições concorrentes, DELETE concorrente com PUT, reimportação do mesmo cupom após DELETE (FR-011), preservação de `receipt_description_mapping` na edição e no DELETE, recusa de outros métodos (PATCH, GET em `/purchases/{id}`), DELETE de compra com `access_key`.
4. `tasks.md`: T001-T003 seguem `[ ]`; a suíte completa do backend, o frontend, o lint e o build não foram rodados.

Sem desvio do `solutions.md` no backend; isolamento por `family_id` e `FOR UPDATE` corretos. Rodada 2 não executada: o dev está bloqueado por ambiente e não há como corrigir sem o Rafael.
