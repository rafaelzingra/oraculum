# Feature Specification: Database Migrations

**Feature Branch**: `feat/022-database-migrations` (docs em `spec/022-database-migrations`)

**Created**: 2026-12-13

**Status**: Approved (decisões do Grill incorporadas no modo autônomo, a revisar pelo Rafael)

**Input**: Feature 022 do Product Vision: o schema deixa de ser recriado por `schema.sql` na inicialização e passa a mudar por migrations versionadas, aplicadas de forma incremental antes do deploy, preservando os dados.

## Contexto e Limites

Hoje `backend/src/main/resources/schema.sql` roda a cada subida do backend (`spring.sql.init.mode=always`), com `CREATE ... IF NOT EXISTS`, `ALTER` e um `UPDATE` de conversão de categorias. Em produção (ADR-002) isso rodaria a cada instância da Lambda e no snapshot, sem controle do que já foi aplicado. Esta feature versiona o schema, tira a aplicação do schema da inicialização e deixa um comando único para aplicá-lo, local, em testes e no CI. O pipeline de produção e o Neon são das features 023 e 024.

### Decisões de Escopo

- **Ferramenta**: Flyway, com migrations SQL versionadas (Grill Q1).
- **Baseline**: o schema atual vira a migration `V1`, idempotente como é hoje, para que bancos locais existentes sejam adotados sem perder dados; o Flyway registra o banco não vazio sem histórico com `baselineOnMigrate` na versão 0 e a `V1` ainda roda (Grill Q2).
- **Aplicação fora da inicialização**: o backend não aplica nem valida schema ao subir; as migrations rodam antes, por um comando próprio (Grill Q3).
- **Só para frente**: sem migrations de reversão; correção é uma nova migration (Grill Q4).
- **Endpoint**: o comando aceita a URL do banco por variável, para usar o endpoint direto do Neon (ADR-002) quando a 024 o chamar.
- Fora de escopo, como no Product Vision: réplicas, mudanças no modelo de dados de negócio (nenhuma tabela ou coluna muda), provisionamento do Neon (023) e execução no pipeline de produção (024).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Banco novo a partir das migrations (Priority: P1)

Como desenvolvedor, quero criar um banco vazio só com as migrations, para ter o mesmo schema de hoje sem o `schema.sql`.

**Independent Test**: Banco PostgreSQL vazio, rodar o comando de migrations e subir o backend; os testes de integração e o Playwright existentes passam sem alteração de comportamento.

**Acceptance Scenarios**:

1. **Given** um banco vazio, **When** o comando de migrations roda, **Then** o schema fica idêntico ao que o `schema.sql` produzia (tabelas, índices, constraints) e o histórico registra a `V1`.
2. **Given** o backend iniciado em banco sem migrations aplicadas, **Then** ele não cria tabelas (falha ao usar, não recria o schema).
3. **Given** `docker compose up` num volume novo, **Then** as migrations rodam antes do backend subir.

### User Story 2 - Banco existente preservado (Priority: P1)

Como pessoa que já usa o banco local, quero atualizar sem perder dados.

**Independent Test**: Banco criado pelo `schema.sql` antigo, com dados; rodar o comando e conferir que os dados continuam e o histórico passa a existir.

**Acceptance Scenarios**:

1. **Given** um banco criado pelo `schema.sql` com dados, **When** o comando roda, **Then** nenhum dado é alterado ou perdido e a `V1` é registrada.
2. **Given** o comando rodando duas vezes, **Then** a segunda não faz nada.

### User Story 3 - Evoluir o schema por migration (Priority: P1)

Como desenvolvedor, quero mudar o schema com uma nova migration, sem editar as antigas.

**Independent Test**: Adicionar uma migration `V2` de teste num banco com dados e aplicar; os dados continuam e só a `V2` roda.

**Acceptance Scenarios**:

1. **Given** a `V1` aplicada, **When** surge a `V2`, **Then** só ela é aplicada, com os dados preservados.
2. **Given** uma migration já aplicada que foi editada, **When** o comando roda, **Then** falha por divergência de checksum, sem alterar o banco.

## Edge Cases

- Execução simultânea do comando (duas pipelines): o Flyway serializa por lock do banco; exige conexão direta, sem pooler de transação.
- Migration que falha no meio: o PostgreSQL desfaz a migration (DDL transacional); nada fica parcial.
- Banco com schema de uma versão anterior ao último `schema.sql`: a `V1` idempotente o completa, como a inicialização fazia.

## Interface

Sem tela. A interface é o comando e a documentação (`docs/local-development.md`).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O schema vive só em migrations versionadas em `backend/src/main/resources/db/migration`; o `schema.sql` é removido.
- **FR-002**: O backend não executa scripts de schema nem Flyway ao iniciar (`spring.sql.init.mode=never`, `spring.flyway.enabled=false`).
- **FR-003**: Existe um comando para aplicar as migrations, com URL, usuário e senha por variável de ambiente, com padrões do desenvolvimento local ([Solutions](solutions.md#comando-de-migrations)).
- **FR-004**: A `V1` produz o mesmo schema do `schema.sql` atual e é segura em banco já existente.
- **FR-005**: Compose local, `scripts/dev/test.mjs` e o CI aplicam as migrations antes de subir o backend ou rodar testes.
- **FR-006**: Migration aplicada não é editada; mudança é nova versão (checksum validado).
- **FR-007**: Testes de integração de schema passam a validar migrations: banco vazio, banco pré-existente com dados e nova versão sobre dados.
- **FR-008**: `docs/local-development.md` documenta o comando, a convenção de nomes e a regra de não editar migrations aplicadas.

### Key Entities

Nenhuma entidade de negócio muda. Surge a tabela de histórico do Flyway (`flyway_schema_history`), de infraestrutura.

## Success Criteria *(mandatory)*

- **SC-001**: Banco vazio, comando de migrations e backend sobem com o schema atual; suítes de backend e Playwright verdes.
- **SC-002**: Banco antigo com dados é adotado sem perda, e uma segunda execução não muda nada.
- **SC-003**: O backend sobe sem ler `schema.sql` nem escrever no schema.

## Assumptions

- Ainda não há produção, então não há banco real a adotar além dos locais; a `V1` idempotente cobre ambos os casos.
- O endpoint direto do Neon e o passo no pipeline são entregues em 023 e 024; aqui basta o comando aceitar a URL por variável.
