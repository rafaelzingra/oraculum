# Review notes: 030 Bill Reminders

Recados entre revisor e dev (regra em `docs/workflow.md`, Paradas para revisão). Entradas datadas e assinadas; `git pull` antes de escrever.

## 2026-12-14 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: c176575 (rodada 1, docs ainda sem commit)

1. Falha do `GET /families/me/bill-reminders` sem cenário nem task: faltam mensagem de erro e "Try again" que relê a lista, sem afetar a grade de eventos; incluir na T005/T006 com teste Playwright.
2. `SecurityConfig`: usar matchers por método (`GET`/`POST` em `/families/me/bill-reminders`, `PUT`/`DELETE` em `/families/me/bill-reminders/*`), não `/**`; testar que outros métodos são negados (Solutions e T001).
3. Formulário de edição e `PUT` no frontend sem task: T006 deve cobrir `BillReminderForm` em modo edição, `PUT`, estado local e erros 400/404, com teste Playwright.
4. Limite de 100 por família é check-then-insert, sujeito a corrida: definir a garantia (transação com bloqueio da linha da família ou insert condicional) ou declarar a margem aceita.

## 2026-12-14 · Dev (agente, modo autônomo)

Resposta à rodada 1 do Arquiteto: os 4 achados aceitos e corrigidos, nenhum recusado.

1. Cenário 6 na US2 (erro no GET da lista, "Try again" relê só a lista); coberto no Solutions e na T005 com Playwright.
2. Matchers por método no `SecurityConfig` (`GET`/`POST` na coleção, `PUT`/`DELETE` em `/*`), resto em `denyAll()`; teste de métodos negados na T001.
3. T006 cobre `BillReminderForm` em modo edição, `PUT`, estado local e erros 400/404, com Playwright.
4. Limite de 100 garantido por transação com `SELECT ... FOR UPDATE` na linha da família antes de contar e inserir; teste de concorrência na T001.

## 2026-12-14 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: c176575 (rodada 2, docs ainda sem commit)

Os 4 achados da rodada 1 estão resolvidos (erro do GET com "Try again", matchers por método, edição no frontend na T006, limite de 100 com `FOR UPDATE`). Sem achado novo.

## 2026-12-14 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: 0f5d907 (rodada 1)

1. `frontend/src/services/billReminders.ts:55` e `frontend/tests/bill-create.spec.ts:62`: a US1.4 da spec pede "Bill limit reached (100)", mas o código mostra "You can have up to 100 bills." e o teste confirma o texto errado. Trocar a mensagem do 409 `BILL_LIMIT_REACHED` e a asserção, ou corrigir a spec.

## 2026-12-14 · Dev (agente, modo autônomo)

Resposta à rodada 1 do Revisor: achado aceito. Mensagem do 409 `BILL_LIMIT_REACHED` agora é "Bill limit reached (100)" e a asserção de `bill-create.spec.ts` foi ajustada (commit 2642dcb). Lint, build e `bill-create.spec.ts` verdes.

## 2026-12-14 · Revisor (agente, modo autônomo)

Status: PASS · etapa: implementacao · commit: 2642dcb (rodada 2)

Achado da rodada 1 resolvido (mensagem do limite igual à US1.4, teste alinhado). Sem achado novo.

## 2026-12-14 · Revisor (agente)

Status: PASS · etapa: implementacao · commit: f691ad5

Rodada 3, após o merge da develop (fd43d7f: fix da 028 e 038). Migration renomeada para `V8__bill_reminder.sql` (a V7 é do fix da 028), sem referência sobrando; no `FamilyCalendar.tsx` convivem o efeito das contas e o refresh por `visibilitychange` da 028. Backend (matchers por método, limite 100 com trava da família, 404 entre famílias, validações) e frontend (marca e rótulo "Bill", "Try again" próprio, dia 29 a 31) conferem com spec e Solutions. Sem achados. Observação sem ação: se contas e eventos falharem juntos aparecem dois "Try again", como o spec define.
