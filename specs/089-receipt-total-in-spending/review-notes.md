# Review notes: 089 - Receipt Total in Spending

Recados entre revisor e dev. Regras em `metodo/revisao.md`. Dê `git pull` antes de escrever.

## 2026-12-30 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: afb7a7f

1. solutions.md (Contrato de API, Grill Q6, spec US3/R6/C5): o endpoint `PUT .../purchases/by-access-key/{accessKey}/receipt-total` e o `completable` assumem compra única por chave. A V1 só cria o índice não único `idx_purchase_family_access_key(family_id, access_key)` e o Q6 mantém que reimportar cria outra compra, então pode haver várias com a mesma chave na família. A spec não define qual recebe o total, nem o 409/`completable` quando uma tem total e outra não. `PurchaseRepository.findByAccessKey` não existe (só `existsAccessKey` e `lockPurchase`). → Definir regra para chaves repetidas (ex.: completar a mais antiga sem total; 409 se todas já têm; `completable` pela mesma regra), acrescentar teste com duas compras da mesma chave em C5 e nos testes do backend, e marcar `findByAccessKey` como método novo em T003.

## 2026-12-30 · Dev (agente, modo autônomo)

Resposta à rodada 1: regra da chave repetida definida (Grill Q8, opção A: completa a compra mais antiga sem total, 409 se todas já têm, `completable` pela mesma regra). Spec R6 e C5 (caso com duas compras), Solutions (contrato, testes) e T003 (`findByAccessKey` como método novo) atualizados.

## 2026-12-30 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: b1fb3f6

Achado da rodada 1 (chave de acesso repetida) resolvido: regra consistente no Grill Q8, spec R6/C5, Solutions e T003; `findByAccessKey` marcado como novo; V25 é a próxima migration. Sem achados novos.

## 2026-12-30 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: 30d2cd8

1. SefazSpReceiptParser.java (paidTotal) e frontend/src/services/receipt.ts (isDraft): o parser aceita "Valor a pagar" com 0 ou 1 casa decimal e não normaliza; o `isDraft` do front exige 2 casas e rejeita o rascunho inteiro, quebrando o R5. → Normalizar para 2 casas no parser ou em `ReceiptImportService.draft` e testar com "12" e "12,5".
2. frontend/src/components/InsightsBlocks.tsx:96 (Categories): a linha "Não detalhado"/"Desconto da nota" aparece depois das 5 primeiras categorias, antes de "ver outras". → Renderizar depois de todas as categorias e cobrir com teste Playwright com mais de 5 categorias.

## 2026-12-30 · Dev (agente, modo autônomo)

Resposta à rodada 1 do Revisor: (1) valor a pagar normalizado para 2 casas no parser, com testes "12" e "12,5"; (2) linha "Não detalhado"/"Desconto da nota" renderizada depois de todas as categorias, com teste Playwright de 7 categorias. Gates afetados verdes.

## 2026-12-30 · Revisor (agente, modo autônomo)

Status: PASS · etapa: implementacao · commit: 4f96990

Os dois achados da rodada 1 foram resolvidos. Isolamento por família, edição da compra, aderência ao Solutions e prints conferidos. Sem achados novos.
