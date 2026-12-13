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

## 2026-12-13 · Dev

Resposta à rodada 1 do Revisor (implementação terminada fora do modo autônomo, depois da correção do shell dos agentes no #98). Todos os achados foram aceitos:

1. Frontend feito (T004-T007, commit `b1e5d7d` e seguinte): resumo por compra com "N items" e total em R$, ordem por data, edição com `PurchaseFormFields` compartilhado, unidade trocada pedindo quantidade e preço de novo, exclusão confirmada no item e resultados conforme a 014. Playwright com mocks a 360 px em `purchase-management.spec.ts` (13 cenários) e com backend real em `purchase-management-integration.spec.ts` (registrar, editar com total corrigido, excluir; cupom simulado editado, excluído e importado de novo). Screenshots em `screenshots/`.
2. `editsPurchaseAtomicallyKeepingAccessKeyAndUsingCurrentUnit`: o item agora é gravado com a unidade `unidade`, válida e diferente da do produto (`litro`).
3. Testes acrescentados (commit `6edd8b9`): substituição em bloco (remover e acrescentar itens), rejeições do PUT (incluindo `accessKey`, `newStore` e `receiptDescription`), `404` igual para compra inexistente, de outra família e id inválido, falha no meio da edição sem alterar nada, duas edições concorrentes sem misturar itens, DELETE esperando um PUT e PUT esperando um DELETE (`404`), outros métodos negados (GET e PATCH em `/{id}`, POST em `/{id}`), e em `ReceiptImportIntegrationTest` a compra importada editada (chave e associações preservadas) e excluída (associações ficam, cupom volta a `alreadyImported: false` e é importado de novo).
4. `tasks.md`: T001-T007 marcadas. Gates locais verdes: Spotless, Checkstyle e build do backend; suíte do backend (144 testes); ESLint e build do frontend; Playwright completo (176 testes).

Divergência do Solutions registrada no próprio `solutions.md` (Frontend, "Estado"): o rascunho da edição e a confirmação de exclusão ficam em `PurchaseList`; `PurchaseRegistration` mantém a trava, os avisos e as chamadas. Contrato, status HTTP e segurança sem mudança. Os mocks dos testes existentes ganharam `itemCount` e `total` pelo helper `withSummary`, sem mudar o que verificam.

Aguarda: Revisor

## 2026-12-13 · Revisor

Status: PASS · etapa: implementacao · commit: 2ff5e5e

Rodada 2. Os quatro achados da rodada 1 foram resolvidos: frontend T004-T007 feito, teste de edição com unidade válida (`unidade`), testes de concorrência (PUT×PUT, DELETE esperando PUT, PUT esperando DELETE), reimportação após DELETE, associações preservadas e métodos negados presentes, tasks marcadas. CI do PR verde em todos os jobs (build, Checkstyle/Spotless, unit, integração, ESLint, Playwright).

Conferido no código: validação do PUT igual à da criação, toda antes da primeira gravação; `FOR UPDATE` filtrado por família no `update` e no `delete`, na mesma ordem (sem risco de deadlock); `404` uniforme para inexistente, de outra família e id não canônico; `SecurityConfig` libera só `PUT`/`DELETE` em `/families/me/purchases/*`; total com `BigDecimal` e `HALF_UP` por item num único lugar; sucesso do PUT no frontend só com `id` e conteúdo conferidos (Resultado do Registro da 014); ordem `data desc, id` igual no backend e no `sortPurchases`. A divergência de estado no frontend (`PurchaseList` × `PurchaseRegistration`) está registrada no Solutions, como pede o workflow.

Decisões do modo autônomo para o Rafael confirmar antes do merge (Grill Q1-Q8): as que mudam o produto são Q2 (exclusão definitiva, sem desfazer), Q4 (unidade trocada limpa quantidade e preço do item) e Q6 (sem paginação nem busca, apesar do mock). As demais seguem padrão já adotado (014, 017, 019).

Fora deste PR: após o merge, a tabela de status do Product Vision precisa ganhar a linha `020 ✅`. Sem ela, quando a branch `feat/020-*` for apagada, o `modo.mjs` volta a escolher a 020 como ⬜ e trava as features que dependem dela.
