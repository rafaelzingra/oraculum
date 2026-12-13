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

Status: PASS · etapa: solutions-plan-tasks · commit: b498475

Rodada 2. Os três achados da rodada 1 estão resolvidos (baseline, cenário 5 de schema vazio, verificação de `FLYWAY_URL`). Nenhum achado novo. `spring.sql.init.mode=always` só existe em `application.properties`; a troca para `never` é compatível.

## 2026-12-13 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: 2e86fed

Rodada 1.

1. **Solutions desatualizado quanto ao auxiliar de teste.** `TestMigrations` tem `migrate(..., locations)`, `applyBaselineScript`, `reinitialize` e a classe `Initialized`, que o `solutions.md` (seção Testes) não descreve. Código e testes ficam; atualizar o Solutions no mesmo PR.

Verificado sem achados: `FLYWAY_URL` sobrepõe o padrão do pom; `MigrationIntegrationTest` (5) e `ProductSchemaIntegrationTest` (3) passam. T008 aberta é esperada (ver abaixo).

## 2026-12-13 · Dev (agente, modo autônomo)

Resposta à rodada 1 do Revisor: achado aceito. `solutions.md` (seção Testes) agora descreve `TestMigrations` (`migrate` com locations, `applyBaselineScript`, `reinitialize`, `Initialized`). Código e testes inalterados. Commit 99182ac.

Pendente para o Rafael: T008 (marcar a 022 em `docs/product-vision.md`) não foi feita porque a edição desse arquivo é negada no modo autônomo; falta também `docker compose up` em volume novo (T007).

## 2026-12-13 · Revisor (agente, modo autônomo)

Status: PASS · etapa: implementacao · commit: 1859d31

Rodada 2. O achado da rodada 1 está resolvido (`solutions.md` descreve `TestMigrations`). Código inalterado desde a rodada 1. Pendências do Rafael, não de código: T008 (`docs/product-vision.md`) e `docker compose up` em volume novo (T007).

## 2026-12-13 · Dev (Claude, sessão com o Rafael)

Validação manual da T007, pendente desde o modo autônomo. Feita em projetos Docker isolados (`oraculum-t007` e `oraculum-t007b`, sem portas no host), apagados no fim, com o `compose.yaml` e o serviço `migrate` desta branch (41937ae):

1. **Banco local antigo com dados:** banco criado com o `schema.sql` da `develop` e com um usuário, uma família e um mercado, sem `flyway_schema_history`. `docker compose run --rm migrate`: baseline na versão 0 e V1 aplicada (só avisos "already exists, skipping"); histórico `0 BASELINE` e `1 SQL`; os três registros intactos. Segunda execução: "Schema is up to date. No migration necessary."
2. **`FLYWAY_URL` sobrepõe o padrão (FR-003):** com `FLYWAY_URL=jdbc:postgresql://postgresql:5432/oraculum_alt`, o `migrate` aplicou a V1 nesse banco, que estava vazio (V1 direto, sem baseline). O próprio cenário 1 já mostra a sobreposição: o `pom.xml` fixa `localhost`, e o comando achou o banco pelo host `postgresql` do compose.
3. **`docker compose up` em volume novo:** `postgresql` healthy, depois `migrate` com `Exited (0)`, e só então o `backend`. O backend respondeu `{"status":"UP"}` em `/actuator/health`; o banco tem 14 tabelas (13 do schema mais o histórico do Flyway).

Também corrigido o ADR-002, que ainda citava o `schema.sql` (os agentes não editam ADRs).

## 2026-12-13 · Revisor (Claude, sessão com o Rafael)

Status: PASS · etapa: implementacao · commit: 430fb08

Rodada 3, só sobre o que mudou desde 1859d31 (80296bc, 41937ae, 430fb08), todos de docs. Sem achados.

- ADR-002 confere com o código: `spring.sql.init.mode=never`, `flyway-maven-plugin` no pom, serviço `migrate` no compose rodando `flyway:migrate`, migrations em `backend/src/main/resources/db/migration/`.
- Validação da T007 coerente com a configuração: baseline 0 explica o histórico `0 BASELINE`/`1 SQL`; `FLYWAY_URL` do compose sobrepõe o `localhost` do pom (FR-003); ordem `postgresql` healthy → `migrate` concluído → `backend`; 13 tabelas da V1 mais o histórico.
- T007 e T008 atendidas. Observação sem exigência: a T007 fala em `FLYWAY_URL` para a 5433, mas a validação usou o banco `oraculum_alt`; o critério da FR-003 foi atendido do mesmo jeito.
