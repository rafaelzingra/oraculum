# Solutions: Feature 024 - Production Deployment

**Feature Branch**: `spec/024-production-deployment`

**Base**: [spec.md](spec.md) e [grill.md](grill.md) (Q1 a Q8); [Solutions da 023](../023-aws-infrastructure/solutions.md) para `infra/`.

## Objetivo

Automatizar em `.github/workflows/deploy.yml` o roteiro de `docs/aws-infrastructure.md` e fechar as proteções que a 023 deixou. Não há endpoint novo: o contrato HTTP não muda, exceto o 429 e o 403 abaixo. Mudanças em dados: uma tabela. Sem recurso AWS novo.

## Decisões Técnicas

### Workflow

`deploy.yml`: gatilhos `push` em `main` e `workflow_dispatch`; `permissions: id-token: write, contents: read`; `concurrency: { group: deploy-production, cancel-in-progress: false }`. Um job `deploy`, com `timeout-minutes: 45`. Passos (scripts em `scripts/deploy/`, bash, para poderem ser lidos e testados fora do YAML):

1. **Guarda**: falha se `github.ref != refs/heads/main` e lista os nomes de secrets e variáveis ausentes (sem valores) (`check-config.sh`).
2. **Credenciais**: `aws-actions/configure-aws-credentials` com `vars.AWS_DEPLOY_ROLE_ARN` e `vars.AWS_REGION`.
3. **Estado** (`ensure-state-bucket.sh`): bucket `oraculum-tfstate-<conta>` (Q6); `head-bucket`; se não existir, cria em `us-east-1` com versionamento, criptografia e bloqueio de acesso público (os mesmos comandos do roteiro da 023). Imprime o nome.
4. **Zip**: Java 21 e `./mvnw -B -Plambda -DskipTests package` em `backend/` (os testes já rodaram no CI do PR).
5. **Terraform**: `hashicorp/setup-terraform`; `terraform init -backend-config="bucket=<estado>"` em `infra/`; `apply` (próxima seção). O workflow passa o ARN do provider OIDC derivado da conta (`arn:aws:iam::<conta>:oidc-provider/token.actions.githubusercontent.com`), sem variável de repositório.
6. **Migrations** (`flyway:migrate` com `FLYWAY_URL` = `vars.NEON_DIRECT_JDBC_URL`, `FLYWAY_USER`, `FLYWAY_PASSWORD`, como na 022): pelo endpoint direto, nunca o pooler.
7. **Lambda** (`publish-lambda.sh`): `update-function-code` com o zip, `aws lambda wait function-updated`, `publish-version`, `wait published-version-active`, `update-alias --name live`. Imprime a versão.
8. **Frontend**: `npm ci` e `npm run build` em `frontend/` (Node 24, como o CI), `aws s3 sync dist s3://<frontend_bucket> --delete` e `create-invalidation /*` com `wait`.
9. **Checagens** (`smoke.sh <url>`): repete cada checagem a cada 10 s por até 3 minutos (cold start, propagação do CloudFront): `GET /` e `GET /login` 200 com `text/html`; `/actuator/health` com `"status":"UP"`; `GET /users/me/notification-reads` sem cookie 401 sem corpo HTML; Function URL direta sem o header responde 403; URL do bucket S3 direta (`https://<frontend_bucket>.s3.amazonaws.com/`) responde 403. As quatro primeiras são as da 023; as duas últimas provam FR-008 e o OAC (spec: US1 cenário 5, FR-006). Fonte da Function URL: novo output `function_url` em `infra/outputs.tf` (`aws_lambda_function_url.live.function_url`; output, não recurso, escolhido por ser mais simples que `get-function-url-config`, sem chamada AWS extra), lido por `terraform output -raw function_url` e passado ao `smoke.sh`.
10. **Resumo** em `$GITHUB_STEP_SUMMARY`: URL do CloudFront, redirects a cadastrar no Google (login e Google Agenda), saídas `backup_role_arn` e `backup_bucket` para as variáveis do backup e a versão publicada. Só valores não sensíveis.

### Valores do `tfvars`

Mapeados por `env` do passo do Terraform como `TF_VAR_*` (Q8), sem arquivo `tfvars`:

| `TF_VAR_` | Origem |
|---|---|
| `neon_pooler_url` | variável `NEON_POOLER_URL` |
| `neon_user`, `neon_password` | secrets `NEON_USER`, `NEON_PASSWORD` |
| `google_client_id`, `google_client_secret` | secrets `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` |
| `gemini_api_key` | secret `GEMINI_API_KEY` |
| `github_repository` | `github.repository` |
| `lambda_zip_path` | `../backend/target/oraculum-lambda.zip` |
| `github_oidc_provider_arn` | derivado da conta |
| `public_base_url` | resolvido (abaixo) |

Nomes de secrets e variáveis do GitHub não podem começar com `GITHUB_`; por isso nenhum usa esse prefixo.

**Apply em dois passos sem intervenção** (`apply.sh`): depois do `init`, lê `terraform output -raw cloudfront_domain` (vazio se a distribuição não existe). Se vazio: `apply -auto-approve` com `public_base_url=""` e lê a saída; em seguida (ou direto, se o domínio já existia) `apply -auto-approve` com `public_base_url=https://<domínio>`. Com a infraestrutura já criada há um único `apply`. Como o alias ignora `function_version` e o código vem do passo 7, `apply` nunca desfaz um deploy.

### Login Google sem estado

`JwtService` ganha `generateLoginState(provider, nonce)` e `parseLoginState(token)`, no padrão de `generateCalendarState` (claim de finalidade própria, validade de 10 minutos, mesma chave; tokens de sessão ou de calendário são rejeitados). `FederatedIdentityController.start` envia esse JWT como `state` (o `nonce` segue indo ao Google em parâmetro próprio e dentro do JWT); o `callback` valida a assinatura, a validade, o provedor e a finalidade, e usa o `nonce` do token para validar o `id_token` como hoje. O `ConcurrentHashMap` `pending` é removido. Falhas mantêm o redirecionamento de erro atual ("Falha no callback federado."). Sem mudança de rota nem de contrato.

### Header de origem

Filtro `OriginSecretFilter` (servlet, antes da cadeia do Spring Security), ativo só quando `app.origin-secret` (de `ORIGIN_SECRET`, já na Lambda pela 023) não é vazio: compara `X-Origin-Secret` em tempo constante; diferente ou ausente responde `403` sem corpo. Vazio não confere nada (local e testes). O CloudFront já injeta o header (023).

### Limite de tentativas de login

Migration `V19__login_attempt.sql`: tabela `login_attempt(email text primary key, failures int not null, window_start timestamptz not null)` com índice em `window_start`. `AuthService.login`, antes de verificar a senha, consulta a linha do e-mail normalizado (minúsculas): se `failures >= 5` e `window_start` tem menos de 15 minutos, `AuthController.login` responde `429` com `{"error":"auth.too_many_attempts"}` sem verificar a senha. Em falha, um upsert incrementa `failures` (ou reinicia a janela se expirou); em sucesso, apaga a linha. O registro da falha é gravado em transação própria (`REQUIRES_NEW`) e não é desfeito quando `AuthService.login` lança a exceção de credenciais inválidas. Vale só para `POST /auth/login`. O frontend mostra a mensagem do 429 pela chave de i18n `auth.too_many_attempts` nos dois idiomas (mesmo caminho de erro do login atual). Limpeza no próprio caminho de falha, sem job agendado: o mesmo upsert, na mesma transação, apaga as linhas com `window_start` anterior a 15 minutos (um `DELETE` por `window_start` indexado). Como `POST /auth/login` é público e sem WAF, isso impede que e-mails aleatórios enchendo a tabela fiquem além da janela de 15 minutos.

### Headers de segurança

Em `infra/cdn.tf`, `data "aws_cloudfront_response_headers_policy"` com o nome `Managed-SecurityHeadersPolicy`, e `response_headers_policy_id` no behavior padrão e nos quatro behaviors da API. Spring Security já envia `nosniff` e `X-Frame-Options` nas respostas da API; o CloudFront cobre o S3. Sem CSP (Q3).

### Role de deploy

Se o primeiro deploy mostrar `AccessDenied` (K1), o agente acrescenta a permissão que faltar em `infra/bootstrap/github-oidc.sh` e o Rafael roda o script de novo (idempotente); o `apply` não altera a própria role.

### Documentação e CI

`docs/aws-infrastructure.md`: nova seção "Deploy automático" (secrets e variáveis a cadastrar, o que o workflow faz, reexecução, rollback manual por `update-alias`) e os passos manuais viram "Operação manual (emergência)". O job `terraform_validate` do CI já cobre `infra/`; o CI ganha `bash -n` e `shellcheck` dos scripts de `scripts/deploy/` e `actionlint` do `deploy.yml` no escopo que já roda para mudanças em `.github/` (mesmo gate `results`, [Plan](plan.md)).

## Testes e Validação

- Backend (testes unitários e de integração existentes no padrão da 028): `state` do login válido, expirado, adulterado e de outra finalidade; callback aceita o `state` gerado por outra instância do controller (dois controllers com a mesma chave); filtro de origem (sem segredo configurado passa; com segredo, certo passa, errado ou ausente 403); limite de login (5 falhas, 429 mesmo com senha certa, sucesso zera, janela expirada reinicia, e-mails diferentes independentes, falha de e-mail novo apaga linhas expiradas de outros e-mails e mantém as vigentes). Teste de integração contra o Postgres real (Testcontainers, padrão do backend): as falhas persistem após `AuthService.login` lançar a exceção (leitura em nova transação) e, com 5 falhas, `AuthController.login` responde 429 sem chamar a verificação de senha (o encoder não é invocado). A suíte completa do backend e o Playwright seguem verdes.
- Scripts: `check-config.sh` e `smoke.sh` testados com `curl` simulado por um servidor local simples nos testes do repositório (`scripts/deploy/tests`, node:test como os de `scripts/ci/tests`).
- Automático: `terraform fmt -check` e `validate`, `actionlint`, `shellcheck`.
- Aceite pós-merge (Rafael, SC-002/SC-003): cadastrar secrets e variáveis; primeiro disparo na `main`; redirects no Google; login Google e login por senha; segundo disparo sem mudanças; bloquear 5 senhas erradas e ver 429; backup manual com as variáveis do backup.
