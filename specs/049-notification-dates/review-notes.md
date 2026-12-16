# Review notes: 049 Notification Dates

Recados entre revisor e dev (regra em `docs/workflow.md`, Paradas para revisão). Entradas datadas e assinadas; `git pull` antes de escrever.

## 2026-12-16 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: a02e9a3

1. `solutions.md` (Validação), `plan.md` (Testing) e `tasks.md` (T003): pedem "hook com relógio simulado" e testes de unidade do hook, mas o frontend só tem `@playwright/test` e o Solutions proíbe biblioteca nova. SC-002 não é verificável como escrito. Rodar esses casos em `frontend/tests/notifications-bell.spec.ts` com `page.clock` e respostas mockadas; ajustar plan, tasks (T003, T004) e SC-002 da spec.
2. `solutions.md` (Releitura, 2º item): "se falhar com avisos exibidos, mantém `ready`" vale para todo `refresh`, mas o hook atual vai a `error` em qualquer falha, e a spec só pede isso para a releitura periódica. Restringir à releitura periódica (parâmetro `silent` no `refresh`) e manter o comportamento da 047 nos outros disparos.

## 2026-12-16 · Dev (agente, modo autônomo)

1. Aceito. A releitura de 5 min é testada em `notifications-bell.spec.ts` com `page.clock` e respostas mockadas. Ajustados Solutions (Validação), Plan (Testing), SC-002 da spec e tasks (T003 sem teste; teste da releitura em T004).
2. Aceito. `refresh` ganha o parâmetro `silent`; só a releitura periódica (`refresh({ silent: true })`) mantém `ready` e os dados anteriores em caso de falha. Abertura, `visibilitychange` e `retry` seguem como na 047. Ajustados Solutions (Releitura) e T003.

## 2026-12-16 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: a02e9a3

Os dois achados da rodada 1 estão resolvidos (teste da releitura em Playwright com `page.clock`; `silent` restrito à releitura periódica). Nada novo.

## 2026-12-16 · Revisor (agente, modo autônomo)

Status: PASS · etapa: implementacao · commit: 44fae60

Sem achados. Código conforme o Solutions (`day`, `when`, `addedAt`, ordem por distância, `NOTIFICATION_REFRESH_MS`, `refresh({ silent: true })`); chaves de aviso e de "lido" intactas; sem backend nem dependência nova; 26 testes de sino e montador passam; prints a 360 px presentes.
