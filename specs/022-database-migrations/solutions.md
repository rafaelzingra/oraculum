# Solutions: Feature 022 - Database Migrations

**Feature Branch**: `spec/022-database-migrations`

**Base**: [spec.md](spec.md) e [grill.md](grill.md) (Q1 a Q6).

## Objetivo

Trocar o `schema.sql` aplicado na inicialização por migrations Flyway aplicadas por um comando separado. Sem endpoint, sem mudança de API, de frontend ou de modelo de dados. Não há contrato de API nesta feature; o contrato é o comando e as variáveis abaixo.

## Decisões Técnicas

### Dependências e configuração

- `pom.xml`: `org.flywaydb:flyway-core` e `org.flywaydb:flyway-database-postgresql` com escopo `test` (usados pela API Java nos testes; versão gerenciada pelo Spring Boot), e o `flyway-maven-plugin` na mesma versão, com `flyway-database-postgresql` como dependência do plugin e `locations=filesystem:src/main/resources/db/migration`. Com o Flyway no classpath de teste, o autoconfigure do Spring é desligado explicitamente.
- `application.properties`: `spring.sql.init.mode=never` e `spring.flyway.enabled=false`. O `schema.sql` é removido. O backend empacotado não leva Flyway no classpath de execução.

### Comando de migrations

`./mvnw -B flyway:migrate` em `backend/`, lendo as variáveis de ambiente do Flyway:

| Variável | Padrão local | Uso em produção (024) |
|---|---|---|
| `FLYWAY_URL` | `jdbc:postgresql://localhost:5432/oraculum` | endpoint direto do Neon (sem `-pooler`) |
| `FLYWAY_USER` | `oraculum` | segredo do pipeline |
| `FLYWAY_PASSWORD` | `oraculum` | segredo do pipeline |

Os padrões ficam como propriedades do plugin no `pom.xml`; a variável de ambiente os sobrepõe (a implementação confirma a precedência na versão usada e, se o plugin não ler a variável, mapeia `FLYWAY_*` para as propriedades `flyway.*`, mantendo esta tabela como contrato). `baselineOnMigrate=true` com `baselineVersion=0` (banco não vazio sem `flyway_schema_history` é registrado na versão 0 e a `V1` idempotente ainda roda; sem isso o `migrate` falha) e `cleanDisabled=true` (nunca `clean`). O mesmo vale no auxiliar de teste.

### Estrutura das migrations (Q2)

`backend/src/main/resources/db/migration/V1__baseline.sql`: conteúdo atual do `schema.sql`, byte a byte, mantendo `IF NOT EXISTS`, `DROP CONSTRAINT IF EXISTS` e o `UPDATE` da 019. Alternativa descartada: sem `baselineOnMigrate` (falha em banco antigo; Grill Q2). Nova migration: `V<n>__<descricao_em_ingles>.sql`, inteira, nunca editada depois de aplicada; correção de erro é uma `V<n+1>`.

### Uso nos ambientes

- **Compose**: novo serviço `migrate` (mesma imagem e volume Maven do `backend`, comando `./mvnw -B flyway:migrate`, `FLYWAY_URL` apontando para o serviço `postgresql`, `depends_on` com `service_healthy`, `restart: "no"`). O `backend` passa a depender de `migrate` com `service_completed_successfully`.
- **`scripts/dev/test.mjs`**: roda o comando contra o `postgresql-test` (porta 5433) antes dos testes de integração e do backend de teste do Playwright.
- **CI**: um passo `./mvnw -B flyway:migrate` com `FLYWAY_*` do banco descartável antes de `-Pintegration-tests test` e antes do "Start backend" do Playwright. Os testes unitários não usam banco.
- **Produção**: o passo de pipeline é da 024; esta feature só garante o comando e as variáveis.

### Testes (Q5)

Auxiliar de teste `TestMigrations` (em `backend/src/test/java/com/oraculum/backend`) que executa o Flyway por API Java com `defaultSchema`/`schemas`, `baselineOnMigrate` (baseline 0) e `cleanDisabled`. API:

- `migrate(url, user, password, schema)`: usa `locations=classpath:db/migration`. A sobrecarga `migrate(url, user, password, schema, String... locations)` aceita outros locais (usada no cenário da `V2` extra).
- `baselineScript()` e `applyBaselineScript(url, user, password)`: leem o `V1__baseline.sql` do classpath e o aplicam por JDBC, simulando o `schema.sql` antigo sobre um banco existente.
- `reinitialize(url, user, password)`: substituto de `startApplication`/`start(url...)` nos testes de schema. Lê o `currentSchema` da URL, migra e reaplica, em ordem, todas as migrations de `db/migration` (idempotentes), sem subir o backend. Reaplicar só a `V1` recriaria tabelas que migrations posteriores removem (ajuste feito na Feature 026, quando a `V3` removeu `pantry_entry`). `mainMigrations()` e `versionAndDescription(path)` listam esses arquivos em ordem de versão, também usados pelo `MigrationIntegrationTest` para montar o histórico esperado. Devolve `Initialized`, um `AutoCloseable` sem recursos, que só mantém o try-with-resources dos testes.

Os `*SchemaIntegrationTest` trocam `start(url...)` (que subia o backend para criar o schema) por `reinitialize`, mantendo as asserções de constraints. Cenários novos, num teste `MigrationIntegrationTest`:

1. Banco vazio: migrar cria o schema e registra a `V1`.
2. Schema não vazio sem `flyway_schema_history`: aplicar o conteúdo da `V1` por JDBC (simula o `schema.sql` antigo), inserir dados, migrar; não falha, dados intactos, histórico com o baseline 0 e a `V1`; segunda execução sem efeito.
3. Nova versão sobre dados: com um local de migrations de teste contendo uma `V2` extra (diretório em `src/test/resources`), só a `V2` roda e os dados ficam.
4. Checksum: alterar uma migration aplicada (cópia temporária) faz o `migrate` falhar com validação.
5. Backend em schema vazio (US1-2, SC-003): subir o contexto Spring do backend contra um schema aleatório vazio, sem migrar, com `spring.sql.init.mode=never` e `spring.flyway.enabled=false`; conferir por JDBC que nenhuma tabela foi criada (zero tabelas no schema).
6. `FLYWAY_URL` (FR-003): executar o comando `./mvnw -B flyway:info` com `FLYWAY_URL` apontando para o `postgresql-test` (5433) e o padrão local (5432) indisponível ou diferente; deve conectar na 5433. Verificação de T001/T007, não teste JUnit.

Os demais testes de integração que sobem contexto Spring assumem o banco já migrado (CI, `test.mjs`).

### Documentação

`docs/local-development.md`: seção "Migrations" com o comando, as variáveis, a convenção de nomes, a regra de não editar aplicadas e a observação do endpoint direto; ajustar a frase dos testes locais.

## Validação

Banco vazio + `flyway:migrate` + backend + Playwright completo; banco antigo (volume local com dados) migrado sem perda; `./mvnw -Pintegration-tests test` e unitários verdes; Checkstyle e Spotless limpos; `docker compose up` em volume novo sobe na ordem `postgresql`, `migrate`, `backend`.
