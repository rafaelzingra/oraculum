# Desenvolvimento local

Este runbook descreve como preparar e executar a Feature 001 no Windows 11 de 64 bits. Linux e macOS não são plataformas oficialmente suportadas nesta feature.

## Pré-requisitos

Instale antes da primeira execução:

- Git for Windows: https://git-scm.com/download/win
- Docker Desktop para Windows com backend WSL 2: https://docs.docker.com/desktop/setup/install/windows-install/
- Docker Compose V2, fornecido pelo Docker Desktop
- Um navegador atualizado

Verifique as ferramentas no PowerShell:

- `git --version`
- `docker --version`
- `docker compose version`
- `docker info`

Para só rodar a aplicação, não é preciso Node.js, Java ou Maven no host: frontend e backend fornecem esses runtimes dentro dos containers. Os testes locais (seção "Testes locais") pedem Java 21 e Node no host.

Versões fixadas pela feature:

- Node.js 24 LTS no container do frontend
- Java 21 no container do backend
- PostgreSQL 17 no container do banco

## Preparação inicial

1. Abra o Docker Desktop e aguarde o engine ficar disponível.
2. Faça o checkout do repositório.
3. Abra o PowerShell na raiz do repositório.
4. Confirme que o arquivo `compose.yaml` está presente.

A instalação dos pré-requisitos termina antes do primeiro início da aplicação. O comando único não instala ferramentas no host.

## Inicialização

Na raiz do repositório, execute:

```powershell
docker compose up --build
```

Esse comando inicia PostgreSQL, aplica as migrations (serviço `migrate`, que termina sozinho), e só então sobe backend e frontend. Mantenha o processo ativo durante o desenvolvimento.

Acessos locais:

- Frontend: http://localhost:5173
- Health check: http://localhost:8080/actuator/health

## Validação

1. Consulte http://localhost:8080/actuator/health e confirme que o estado geral é `UP`.
2. Abra o frontend em http://localhost:5173 e confirme que a tela de login carrega.
3. Pare o serviço PostgreSQL ou o container `postgresql` e confirme que o health check deixa de responder `UP`.
4. Reinicie o PostgreSQL e confirme que o health check volta a `UP`.

O frontend não mostra mais o estado do health check: ele é só para quem desenvolve.

O frontend não participa do cálculo da saúde. Ele apenas consome a resposta da API.

## Desenvolvimento com alterações de código

- Frontend: o Vite observa os arquivos montados e aplica HMR no navegador.
- Backend: alterações em arquivos Java são recompiladas e o Spring Boot DevTools reinicia o contexto da aplicação no container.
- Não execute `docker compose up` novamente após uma alteração normal em frontend ou backend.
- Execute novamente o Compose ou reconstrua os serviços quando alterar Dockerfiles, imagens base, dependências, arquivos do Compose ou manifests de dependências.

## Testes locais

Com Docker, Java 21 e Node no host, na raiz do repositório:

```powershell
node scripts/dev/test.mjs            # backend (unit + integração) e Playwright
node scripts/dev/test.mjs backend    # só backend
node scripts/dev/test.mjs e2e        # só Playwright, com o backend real
node scripts/dev/test.mjs e2e -- tests/receipt-import.spec.ts
```

O script sobe o banco descartável `postgresql-test` (porta 5433, perfil `test` do Compose), roda os testes e derruba o banco e o backend ao sair, inclusive com Ctrl+C. Ele aplica as migrations (`flyway:migrate`) no banco descartável antes dos testes, não usa o banco de desenvolvimento, porque os testes de schema apagam tabelas, e pode rodar com o `docker compose up` ativo (backend de teste na 8081, Vite na 5174).

## Migrations

O schema do banco é criado e evoluído por migrations Flyway em `backend/src/main/resources/db/migration`. O backend não cria tabelas ao subir; o Compose roda o serviço `migrate` antes dele. Para aplicar à mão (por exemplo, depois de criar uma migration), em `backend/`:

```powershell
./mvnw -B flyway:migrate
./mvnw -B flyway:info      # situação das migrations
```

Variáveis de ambiente, com o padrão local entre parênteses:

- `FLYWAY_URL` (`jdbc:postgresql://localhost:5432/oraculum`): em produção, o endpoint direto do banco, nunca o pooler.
- `FLYWAY_USER` (`oraculum`) e `FLYWAY_PASSWORD` (`oraculum`).

Regras:

- Cada migration é um arquivo `V<n>__<descricao_em_ingles>.sql` (por exemplo `V2__add_store_notes.sql`), com a próxima versão em sequência.
- Nunca edite uma migration já aplicada: o Flyway valida o checksum e o `migrate` falha. Para corrigir, crie uma nova versão.
- Um banco existente sem histórico do Flyway é registrado na versão 0 e a `V1` (idempotente) roda sobre ele, sem perda de dados.
- Os testes locais e a CI aplicam as migrations no banco descartável antes de rodar.

## Dados locais e parada

Parar os serviços normalmente não remove o volume do PostgreSQL:

```powershell
docker compose down
```

Inicie novamente com:

```powershell
docker compose up --build
```

Para remover explicitamente os dados locais e recriar o banco:

```powershell
docker compose down --volumes
docker compose up --build
```

Essa ação é destrutiva para os dados locais.

## Logs

Consulte todos os logs:

```powershell
docker compose logs -f
```

Consulte um serviço específico:

```powershell
docker compose logs -f frontend
docker compose logs -f backend
docker compose logs -f postgresql
```

## Troubleshooting básico

### Docker Desktop não inicia ou não responde

1. Abra Docker Desktop e aguarde o engine ficar disponível.
2. Confirme que WSL 2 está instalado e ativo.
3. Execute `docker info`.

### Porta 5173 ou 8080 já está em uso

Identifique o processo que usa a porta no Windows e encerre-o ou ajuste o ambiente antes de iniciar o Compose. Não publique outro serviço local na mesma porta sem atualizar a configuração documentada.

### Imagem ou dependência não pode ser obtida

Confira conexão com a internet, proxy corporativo e credenciais do Docker. Nenhuma conta do projeto ou credencial AWS é necessária.

### PostgreSQL não fica disponível

1. Execute `docker compose ps`.
2. Consulte `docker compose logs -f postgresql`.
3. Confirme que o volume não está corrompido e execute `docker compose down` seguido de `docker compose up --build`.

### Backend não alcança PostgreSQL

1. Confirme que o serviço `postgresql` está saudável.
2. Consulte `docker compose logs -f backend`.
3. Confirme que o backend está usando a rede interna do Compose e o host `postgresql`.

### Frontend não alcança a API

1. Consulte http://localhost:8080/actuator/health.
2. Consulte `docker compose logs -f frontend backend`.
3. Confirme que o frontend usa o proxy local configurado para o backend.

## Produção na AWS

O ambiente de produção (Terraform, apply, migrations, backup) está em [aws-infrastructure.md](aws-infrastructure.md). O desenvolvimento continua local.
