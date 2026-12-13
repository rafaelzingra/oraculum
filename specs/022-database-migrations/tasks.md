# Tasks: Database Migrations

**Input**: Documentos em `specs/022-database-migrations/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md)

**Organization**: Tarefas por user story. Regras e decisões ficam na Spec e no Solutions; as tarefas só os referenciam.

**Bloqueio**: as tasks são feitas na `feat/022-database-migrations`, criada a partir da `spec/022-database-migrations` sem esperar merge, com PR único de docs e código (modo autônomo, `docs/workflow.md`). Um commit por task citando o ID.

## Phase 1: User Story 1 - Banco novo a partir das migrations (Priority: P1)

**Independent Test**: conforme a US1 da [Spec](spec.md).

- [x] T001 [US1] **Migrations e comando** (Plan, etapa 1): `V1__baseline.sql` com o conteúdo do `schema.sql`, dependências e plugin no `backend/pom.xml`, `spring.sql.init.mode=never` e `spring.flyway.enabled=false`; remover o `schema.sql` ([Solutions](solutions.md#dependências-e-configuração)). Conferir que `flyway:migrate` em banco vazio gera o mesmo schema (comparar com um banco criado pelo `schema.sql` antigo). Configurar `baselineOnMigrate=true`, `baselineVersion=0` e `cleanDisabled=true`. Critério FR-003: `FLYWAY_URL` apontando para o `postgresql-test` (5433) sobrepõe o padrão (5432), conferido com `flyway:info` (Solutions, teste 6); se o plugin não ler a variável, mapear `FLYWAY_*` para `flyway.*` e registrar o mecanismo no Solutions.
- [x] T002 [US1] **Ambientes** (Plan, etapa 2): serviço `migrate` no `compose.yaml`, passo no `scripts/dev/test.mjs` e passos no `.github/workflows/ci.yml` (integração e Playwright) ([Solutions](solutions.md#uso-nos-ambientes)). Suítes de backend e Playwright completas verdes.

## Phase 2: User Story 2 - Banco existente preservado (Priority: P1)

- [x] T003 [US2] **Auxiliar e testes de schema** (Plan, etapa 3): `TestMigrations` e adaptação dos `*SchemaIntegrationTest` para migrar o schema aleatório em vez de subir o backend; o teste do cenário 5 sobe o backend sem migrar ([Solutions, Testes](solutions.md#testes-q5)).
- [x] T004 [US2] **`MigrationIntegrationTest`**: cenários 1 e 2 (banco vazio; schema não vazio sem histórico com dados, baseline 0 e segunda execução sem efeito) e cenário 5 (backend em schema vazio não cria tabelas, US1-2/SC-003).

## Phase 3: User Story 3 - Evoluir o schema por migration (Priority: P1)

- [x] T005 [US3] **Cenários 3 e 4** no `MigrationIntegrationTest`: `V2` de teste sobre dados e falha por checksum alterado.

## Phase 4: Fechamento

- [ ] T006 **Documentação**: seção "Migrations" em `docs/local-development.md` (comando, variáveis, nomes, regra de não editar aplicadas, endpoint direto) e ajuste da frase dos testes locais (FR-008).
- [ ] T007 **Validação manual**: banco local antigo com dados (sem `flyway_schema_history`) migrado sem perda, `FLYWAY_URL` para a 5433 sobrepondo o padrão (FR-003) e `docker compose up` em volume novo na ordem esperada ([Solutions, Validação](solutions.md#validação)); gates (Checkstyle, Spotless, unitários, integração, Playwright).
- [ ] T008 **Status**: marcar a 022 como concluída em `docs/product-vision.md` (tabela de status) ao final do PR.

## Dependências

T001 antes de T002 e T003. T004 e T005 depois de T003. T007 e T008 por último.
