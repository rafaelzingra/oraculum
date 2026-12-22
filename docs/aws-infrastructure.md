# Infraestrutura AWS

Produção da [ADR-002](adr/ADR-002-serverless-low-cost-hosting.md) descrita em Terraform (`infra/`): S3 + CloudFront para o frontend, Lambda (Function URL) para o backend, SSM para os parâmetros, bucket de backup com role OIDC para o GitHub Actions. Região `us-east-1`; o banco é o Neon, criado à mão. O ambiente de desenvolvimento continua sendo o local (ver [local-development.md](local-development.md)).

O deploy é automático (seção abaixo): o workflow `.github/workflows/deploy.yml` faz o `apply`, as migrations, o envio da Lambda e da SPA a cada push na `main`. O custo estimado da ADR-002 (teto de R$ 5 por mês) foi aprovado pelo Rafael antes do primeiro deploy. Nenhum agente roda `terraform apply` nem comandos `aws`; quem aplica é o workflow. O budget `oraculum-mensal` (US$ 1, alertas por e-mail) já existe, foi criado à mão e fica fora do Terraform.

## Deploy automático

O workflow `deploy.yml` roda em push na `main` e sob demanda (`workflow_dispatch`, só na `main`), com `concurrency` `deploy-production` (sem cancelar um deploy em andamento) e a role `oraculum-github-deploy` por OIDC.

**Cadastre no GitHub** (Settings, Secrets and variables, Actions):

- Secrets: `NEON_USER`, `NEON_PASSWORD`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GEMINI_API_KEY`, `ALLOWED_EMAILS` (array JSON com os e-mails que podem ter conta, por exemplo `["voce@exemplo.com"]`; fora dele, cadastro e login são recusados).
- Opcional (feature 052): secret `ADMIN_EMAILS` (array JSON com os e-mails que veem o painel de administração, em `/administracao`; sem o secret, todo usuário logado vê). A role de execução da Lambda ganha a policy `oraculum-backend-admin-read`, só leitura: `cloudwatch:GetMetricData`, `lambda:GetAlias` e `lambda:GetFunction` na própria função e `budgets:ViewBudget` no orçamento `oraculum-mensal`. O CloudFront encaminha `/admin/*` à Lambda.
- Variáveis: `AWS_DEPLOY_ROLE_ARN` (ARN impresso pelo bootstrap da role), `AWS_REGION` (`us-east-1`), `NEON_POOLER_URL` (JDBC do endpoint `-pooler`), `NEON_DIRECT_JDBC_URL` (JDBC do endpoint direto, usado nas migrations).
- Depois do primeiro deploy, as variáveis do backup (`AWS_BACKUP_ROLE_ARN`, `BACKUP_BUCKET`, valores no resumo do deploy) e os redirects no Google Console (também no resumo).

**O que o workflow faz**, em ordem (scripts em `scripts/deploy/`):

1. Confere que a ref é a `main` e lista os nomes de secrets e variáveis ausentes (`check-config.sh`).
2. Assume a role por OIDC e garante o bucket de estado `oraculum-tfstate-<conta>` (`ensure-state-bucket.sh`).
3. Gera o zip da Lambda, roda `terraform init` e `apply`. Os valores do `tfvars` vêm como `TF_VAR_*` e o apply em dois passos é automático (`apply.sh`).
4. Roda as migrations pelo endpoint direto do Neon.
5. Atualiza o código da Lambda, publica a versão e move o alias `live` (`publish-lambda.sh`).
6. Constrói a SPA, envia ao S3 e invalida o CloudFront.
7. Roda as checagens (`smoke.sh`, com novas tentativas por até 3 minutos): `/`, `/login`, `/actuator/health`, API sem cookie com 401 sem HTML e acesso direto à Function URL e ao bucket S3 com 403. Qualquer falha reprova o deploy.
8. Publica o resumo (URL, redirects do Google, variáveis do backup, versão da Lambda).

**Reexecução**: dispare o workflow de novo pela aba Actions; sem mudanças, o `apply` não altera nada. **Rollback**: mova o alias para uma versão anterior com `aws lambda update-alias --function-name <função> --name live --function-version <versão>`; o próximo deploy publica uma versão nova. Se o primeiro deploy mostrar `AccessDenied`, acrescente a permissão em `infra/bootstrap/github-oidc.sh` e rode o script de novo (idempotente).

A Lambda só aceita requisições com o header `X-Origin-Secret` injetado pelo CloudFront (`ORIGIN_SECRET`), e o login por senha bloqueia o e-mail por 15 minutos depois de 5 falhas (resposta 429).

## Operação manual (emergência)

Os passos abaixo repetem à mão o que o workflow faz. Use só se o deploy automático estiver indisponível.

## Pré-requisitos

- Terraform `>= 1.10` e AWS CLI v2, com o perfil `oraculum` configurado (`AWS_PROFILE=oraculum`; o perfil padrão pode ser de outra região).
- Projeto no Neon (PostgreSQL 17) com dois endereços: o `-pooler` (usado pelo backend) e o direto (migrations e backup).
- Cliente OAuth do Google (Client ID e secret).
- Java 21 para gerar o zip: `cd backend && ./mvnw -B -Plambda -DskipTests package` cria `backend/target/oraculum-lambda.zip`.

## Role de deploy do GitHub (uma vez)

O provider OIDC do GitHub e a role `oraculum-github-deploy` (só a `main` assume, permissões limitadas a recursos `oraculum-*`) ficam fora do Terraform e foram criados uma vez por:

```bash
AWS_PROFILE=oraculum bash infra/bootstrap/github-oidc.sh
```

O script é idempotente e imprime o ARN da role e o do provider (este vai em `github_oidc_provider_arn`). O deploy automático (Feature 024) usa essa role.

## Bootstrap do estado (uma vez)

O estado fica em um bucket S3 criado fora do Terraform (nome globalmente único, não versionado):

```bash
export AWS_PROFILE=oraculum
BUCKET=<nome-do-bucket-de-estado>
aws s3api create-bucket --bucket $BUCKET --region us-east-1
aws s3api put-bucket-versioning --bucket $BUCKET --versioning-configuration Status=Enabled
aws s3api put-bucket-encryption --bucket $BUCKET --server-side-encryption-configuration '{"Rules":[{"ApplyServerSideEncryptionByDefault":{"SSEAlgorithm":"AES256"}}]}'
aws s3api put-public-access-block --bucket $BUCKET --public-access-block-configuration BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true
```

## terraform.tfvars

Crie `infra/terraform.tfvars` (ignorado pelo Git; nunca versione):

```hcl
neon_pooler_url      = "jdbc:postgresql://<host>-pooler.<regiao>.aws.neon.tech/<banco>?sslmode=require"
neon_user            = "<usuario>"
neon_password        = "<senha>"
google_client_id     = "<id>"
google_client_secret = "<secret>"
gemini_api_key       = "<chave do Google AI Studio>"
allowed_emails       = "[\"voce@exemplo.com\"]"
github_repository    = "<owner>/<repo>"
lambda_zip_path      = "../backend/target/oraculum-lambda.zip"
# github_oidc_provider_arn = "arn:aws:iam::<conta>:oidc-provider/token.actions.githubusercontent.com"
```

O provider OIDC do GitHub é único por conta. Se o apply falhar com `EntityAlreadyExists`, ou se a conta já tiver o provider, preencha `github_oidc_provider_arn` com o ARN existente (o Terraform então não cria o provider). A feature de deploy reutiliza o mesmo provider.

## Apply em dois passos

O domínio do CloudFront só existe depois do primeiro apply, e a Lambda precisa dele em `FRONTEND_URL`.

```bash
cd infra
terraform init -backend-config="bucket=$BUCKET"
terraform plan
terraform apply          # passo 1: public_base_url = ""
terraform output cloudfront_domain
```

Passo 2: informe `public_base_url = "https://<cloudfront_domain>"` no `terraform.tfvars` e rode `terraform apply` de novo. Isso atualiza `FRONTEND_URL`, `GOOGLE_OIDC_REDIRECT_URI` e `GOOGLE_CALENDAR_REDIRECT_URI` apenas em `$LATEST`. O alias `live` ignora `function_version` (o Terraform nunca desfaz um deploy), então publique e mova o alias pela CLI:

```bash
FN=$(terraform output -raw lambda_function_name)
VERSION=$(aws lambda publish-version --function-name $FN --query Version --output text)
aws lambda update-alias --function-name $FN --name live --function-version $VERSION
aws lambda get-function-configuration --function-name $FN --qualifier live --query 'Environment.Variables.FRONTEND_URL'
```

O mesmo procedimento vale para cada envio manual do zip: `aws lambda update-function-code --function-name $FN --zip-file fileb://backend/target/oraculum-lambda.zip`, depois `publish-version` e `update-alias`. No console do Google, cadastre os redirects `https://<cloudfront_domain>/auth/federated/google/callback` (login) e `https://<cloudfront_domain>/families/me/calendar/callback` (Google Agenda).

## SPA e migrations

Envio manual da SPA:

```bash
cd frontend && npm ci && npm run build
aws s3 sync dist s3://$(terraform -chdir=../infra output -raw frontend_bucket) --delete
aws cloudfront create-invalidation --distribution-id $(terraform -chdir=../infra output -raw cloudfront_distribution_id) --paths '/*'
```

Migrations (feature 022), pelo endpoint direto do Neon (nunca o pooler):

```bash
cd backend
FLYWAY_URL=jdbc:postgresql://<host-direto>/<banco>?sslmode=require FLYWAY_USER=<usuario> FLYWAY_PASSWORD=<senha> ./mvnw -B flyway:migrate
```

## Checagens

Pela URL do CloudFront:

- `GET /` e uma rota da SPA (por exemplo `/login`) retornam 200 com HTML.
- `GET /actuator/health` retorna `{"status":"UP"}` (sem checar o banco em produção).
- `GET /users/me/notification-reads` sem cookie retorna 401 sem corpo HTML.
- Login com o Google e cookies de sessão funcionam.
- O bucket do frontend nega acesso direto (403 pela URL do S3).
- O budget `oraculum-mensal` continua intacto e um segundo `terraform plan` não mostra diferenças.

Prefixos novos da API exigem um behavior novo em `infra/cdn.tf` (`api_path_patterns`; limite de 5 behaviors). Um prefixo com rota na própria raiz (como `POST /families`) usa o padrão sem barra (`/families*`), porque `/families/*` não casa com `/families`.

## Backup e restauração

O workflow `.github/workflows/db-backup.yml` roda semanalmente (domingo, 06:00 UTC) e sob demanda (`workflow_dispatch`). Ele assume a role `backup_role_arn` por OIDC (sem chave de longa duração), faz `pg_dump --format=custom` do Neon e envia para `s3://<backup_bucket>/backups/oraculum-<UTC>.dump`; os arquivos expiram em 30 dias.

Configuração no GitHub: variáveis do repositório `AWS_BACKUP_ROLE_ARN` (saída `backup_role_arn`), `AWS_REGION` (`us-east-1`) e `BACKUP_BUCKET` (saída `backup_bucket`), e o segredo `NEON_DIRECT_URL` (URL direta do Neon no formato `postgresql://...`). A role só aceita a `main`; o workflow agendado e o disparo manual só funcionam depois que ele estiver na `main`.

Restauração, em um banco vazio:

```bash
aws s3 cp s3://<backup_bucket>/backups/<arquivo>.dump .
pg_restore --no-owner --dbname "<url-direta-do-destino>" <arquivo>.dump
```

## Destruição

`terraform destroy` remove os recursos, exceto os buckets não vazios (`force_destroy=false`): esvazie-os antes, de propósito. O bucket de estado e o budget ficam fora do Terraform.

## Consulta à SEFAZ a partir de São Paulo

A SEFAZ-SP só responde a conexões do Brasil, então a importação de cupom usa a Lambda `oraculum-sefaz-fetch` em `sa-east-1` (`infra/sefaz.tf`, código em `infra/sefaz-fetch/`). O que ela exige:

- **SCP da organização:** a política de regiões precisa liberar `lambda:*`, `logs:*` e `iam:PassRole` em `sa-east-1` (sem o `iam:PassRole`, o `terraform apply` não consegue entregar a role à função) (feito pelo Rafael em 2026-12-21, bloco `SaEast1LambdaOnly`).
- **Role de deploy:** a política inclui `sa-east-1` desde a mesma data. Numa role criada antes, rode de novo o `infra/bootstrap/github-oidc.sh` **antes do deploy**, ou o `terraform apply` falha por falta de permissão.

O passo "Check SEFAZ access from São Paulo" do deploy consulta a SEFAZ pela função e só avisa se não conseguir, porque a SEFAZ pode estar fora do ar. Nos logs do backend, `motivo=FETCH_FUNCTION` indica problema na função ou na permissão; `motivo=NETWORK`, que nenhuma tentativa passou: em geral a SEFAZ derrubando as conexões, ou, se houver um aviso "Chamada à função de consulta à SEFAZ falhou" antes, a chamada entre as regiões.
