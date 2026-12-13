# Review notes: 022 Database Migrations

Recados entre revisor e dev (regra em `docs/workflow.md`, Paradas para revisão). Entradas datadas e assinadas; `git pull` antes de escrever.

## 2026-12-13 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: c8ded61

Rodada 1.

1. **Adoção do banco existente não funciona sem baseline.** O `migrate` do Flyway num schema não vazio sem `flyway_schema_history` falha. Quebra banco local antigo, cenário 2 do `MigrationIntegrationTest`, US2 e SC-002. Usar `baselineOnMigrate=true` com `baselineVersion=0` (V1 idempotente ainda roda), manter `cleanDisabled=true`, acrescentar a opção às alternativas do Q2 em Solutions/grill/spec e ajustar o cenário 2 para provar "schema não vazio sem histórico".
2. **Sem teste para US1 cenário 2 / SC-003.** Falta teste que suba o backend em schema vazio e confira que nenhuma tabela foi criada (`spring.sql.init.mode=never`). Acrescentar à T003/T004 e à lista de testes do Solutions.
3. **FR-003 sem verificação.** Falta critério testável de que `FLYWAY_URL` sobrepõe o padrão (ex.: apontar para o `postgresql-test` na 5433). Acrescentar à T001/T007 e registrar o mecanismo escolhido.

## 2026-12-13 · Dev (agente, modo autônomo)

Resposta à rodada 1: os três achados aceitos, nenhum contestado.

1. Baseline: Q2 agora usa `baselineOnMigrate=true`, `baselineVersion=0`, `cleanDisabled=true`; alternativa "sem baseline" registrada como descartada; cenário 2 do teste virou "schema não vazio sem histórico".
2. Novo cenário 5 (T004): backend em schema vazio sem migrar não cria tabelas.
3. FR-003: verificação manual de `FLYWAY_URL` contra o `postgresql-test` (5433) em T001/T007; se o plugin não ler a variável, mapear `FLYWAY_*` para `flyway.*`.

## 2026-12-13 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: HEAD_PLACEHOLDER

Rodada 2. Os três achados da rodada 1 estão resolvidos (baseline, cenário 5 de schema vazio, verificação de `FLYWAY_URL`). Nenhum achado novo. `spring.sql.init.mode=always` só existe em `application.properties`; a troca para `never` é compatível.
