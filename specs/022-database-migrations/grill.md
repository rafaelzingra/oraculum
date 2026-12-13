# Grill: Feature 022 - Database Migrations

**Feature Branch**: `spec/022-database-migrations`

**Status**: Ready for Solutions

**Base da análise**: Product Vision (Feature 022, Guardrails), ADR-002, `schema.sql`, `application.properties`, `compose.yaml`, `.github/workflows/ci.yml`, `scripts/dev/test.mjs`, testes `*SchemaIntegrationTest` e `docs/local-development.md`.

## Perguntas obrigatórias

- **Dependências reais**: nenhuma (Product Vision). Implementável agora; a 023 e a 024 é que dependem desta.
- **Insumos externos**: nenhum. Não é preciso conta no Neon nem AWS: o comando é testado em PostgreSQL local e só aceita a URL por variável. Não há BLOQUEIO.

## Limites Já Documentados

- **D1 - Critical**: O schema deixa de ser aplicado na inicialização; migrations rodam antes do deploy, pelo endpoint direto do Neon (Product Vision, ADR-002).
- **D2 - Critical**: O banco continua PostgreSQL, local e no Neon.
- **D3 - Critical**: Sem réplicas e sem mudança de modelo de negócio.

## Questões Resolvidas

- **Q1 - Ferramenta**: Decidido no modo autônomo (2026-12-13), revisar: opção A, Flyway com SQL puro (o schema já é SQL; um plugin Maven e a API Java servem ao comando, aos testes e ao pipeline). Alternativas: B) Liquibase (XML/YAML, mais pesado para SQL existente); C) runner próprio com tabela de versões (menos dependência, mas reimplementa lock, checksum e histórico).
- **Q2 - Adoção do banco existente**: Decidido no modo autônomo (2026-12-13), revisar: opção A, `V1` = conteúdo atual do `schema.sql`, mantido idempotente, com `baselineOnMigrate=true` e `baselineVersion=0` (o Flyway recusa `migrate` em schema não vazio sem `flyway_schema_history`; o baseline 0 registra o banco antigo e a `V1` idempotente ainda roda, completando o que faltar), `cleanDisabled=true`. Alternativas: A2) sem `baselineOnMigrate` (falha em banco antigo); B) `V1` não idempotente com `baselineOnMigrate` na versão 1 (exige saber se o banco é antigo; um banco antigo incompleto não seria completado); C) recomeçar do zero e descartar o banco local (perde dados).
- **Q3 - Quem aplica e quando**: Decidido no modo autônomo (2026-12-13), revisar: opção A, comando separado (plugin Maven `flyway:migrate`), chamado pelo Compose (serviço de execução única antes do backend), por `scripts/dev/test.mjs` e pelo CI; o backend não aplica nem valida. Alternativas: B) Flyway no startup do Spring (volta ao problema do snapshot e das várias instâncias, contra a decisão do Rafael); C) validar o schema no startup (consulta o banco na inicialização, vetado pela ADR-002).
- **Q4 - Reversão**: Decidido no modo autônomo (2026-12-13), revisar: opção A, só para frente; erro é corrigido com nova migration, e o backup agendado (023) é a rede de segurança. Alternativas: B) scripts `U` de undo (recurso pago do Flyway); C) rollback automático no pipeline (fora de escopo da 024).
- **Q5 - Testes de schema**: Decidido no modo autônomo (2026-12-13), revisar: opção A, os testes `*SchemaIntegrationTest` (schema aleatório por teste) chamam um auxiliar que executa o Flyway por API Java nesse schema, em vez de subir o backend; o cenário "dropar tabela e subir de novo" vira "banco pré-existente sem histórico" e "nova migration sobre dados". Alternativas: B) subir o backend com Flyway ligado só nos testes (o backend em teste passa a diferir do real); C) remover esses testes (perde cobertura de constraints).
- **Q6 - Endpoint do Neon**: Decidido no modo autônomo (2026-12-13), revisar: opção A, o comando lê `FLYWAY_URL`, `FLYWAY_USER` e `FLYWAY_PASSWORD`, com padrões locais; a 024 aponta para o endpoint direto. Alternativas: B) reutilizar `DB_URL` (que em produção é o do pooler, errado para migrations).

## Riscos

- **K1 - Important**: Editar a `V1` depois de aplicada quebra o checksum dos bancos existentes. Mitigação: regra documentada (FR-006) e checksum validado pelo Flyway.
- **K2 - Important**: Os testes de integração e o Playwright dependiam do schema criado na subida. Mitigação: CI, `test.mjs` e Compose aplicam as migrations antes (FR-005); todo teste de integração que sobe contexto exige o schema já migrado.
- **K3 - Minor**: Versão do Flyway e do driver precisam combinar com o Spring Boot 3.5.9 (pacote `flyway-database-postgresql`). Mitigação: usar a versão gerenciada pelo Boot.
- **K4 - Minor**: O `UPDATE` de categorias da 019 dentro da `V1` roda sobre bancos antigos; já era assim e é idempotente.

## Itens para Solutions

- Dependências e configuração do Maven e do Spring.
- Comando, variáveis e uso no Compose, `test.mjs` e CI.
- Estrutura das migrations e convenção de nomes.
- Auxiliar de testes e os cenários a cobrir.

## Recommendation

**Ready for Solutions**

Sem pontos em aberto nem bloqueio. Q1 a Q6 decididas no modo autônomo, para revisão do Rafael.
