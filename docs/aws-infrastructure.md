# Infraestrutura AWS

Produção da [ADR-002](adr/ADR-002-serverless-low-cost-hosting.md) descrita em Terraform (`infra/`): S3 + CloudFront para o frontend, Lambda (Function URL) para o backend, SSM para os parâmetros, bucket de backup com role OIDC para o GitHub Actions. Região `us-east-1`; o banco é o Neon, criado à mão. O ambiente de desenvolvimento continua sendo o local (ver [local-development.md](local-development.md)).

O `apply` é manual, feito pelo Rafael, e só depois de aprovar o custo estimado da ADR-002 (teto de R$ 5 por mês). Nenhum agente roda `terraform apply` nem comandos `aws`. O budget `oraculum-mensal` (US$ 1, alertas por e-mail) já existe, foi criado à mão e fica fora do Terraform.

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

O script é idempotente e imprime o ARN da role e o do provider (este vai em `github_oidc_provider_arn`). O deploy automático é da Feature 024; os passos manuais abaixo valem até ela.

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

Prefixos novos da API exigem um behavior novo em `infra/cdn.tf` (`api_path_patterns`; limite de 5 behaviors).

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
