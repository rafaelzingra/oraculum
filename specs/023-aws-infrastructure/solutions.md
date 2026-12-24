# Solutions: Feature 023 - AWS Infrastructure

**Feature Branch**: `spec/023-aws-infrastructure`

**Base**: [spec.md](spec.md) e [grill.md](grill.md) (Q1 a Q10).

## Objetivo

Descrever em Terraform a produção da ADR-002 e entregar o ponto de entrada da Lambda, o backup e a documentação. Sem endpoint novo, sem mudança de API, de frontend ou de modelo de dados. Não há contrato de API; o contrato é a lista de recursos, variáveis e saídas abaixo. Terraform `>= 1.10` (lock nativo do S3) e provider `hashicorp/aws` 6.x, versões fixadas em `.terraform.lock.hcl` versionado.

## Decisões Técnicas

### Estrutura

```
infra/
  versions.tf  backend.tf  variables.tf  outputs.tf  main.tf (providers/locals)
  frontend.tf   # S3 + OAC
  cdn.tf        # CloudFront
  lambda.tf     # IAM, função, alias, URL, logs
  ssm.tf        # parâmetros
  backup.tf     # bucket, lifecycle, OIDC, role
.github/workflows/db-backup.yml
```

`backend.tf`: bucket de estado informado por `-backend-config` (nome não versionado), `use_lockfile=true`, `encrypt=true`. Bootstrap (uma vez, documentado, feito pelo Rafael depois de aprovar o custo): `aws s3api create-bucket --profile oraculum` em `us-east-1`, versionamento, criptografia padrão e bloqueio de acesso público. Provider com `region = "us-east-1"` fixo (o perfil padrão do Rafael é outra região) e `default_tags` (`project=oraculum`); o roteiro usa `AWS_PROFILE=oraculum`.

### Variáveis e saídas

| Variável | Sensível | Uso |
|---|---|---|
| `public_base_url` | não | padrão `""`; URL pública (`https://<id>.cloudfront.net`); alimenta `FRONTEND_URL` e o redirect do Google |
| `neon_pooler_url`, `neon_user`, `neon_password` | sim (url não) | `DB_URL` (endpoint `-pooler`), `DB_USERNAME`, `DB_PASSWORD` |
| `google_client_id`, `google_client_secret` | secret sim | `GOOGLE_OIDC_*` |
| `github_repository` | não | `owner/repo` na confiança OIDC |
| `lambda_zip_path` | não | zip do backend para a criação |
| `github_oidc_provider_arn` | não | padrão `""`; ARN de um provider OIDC do GitHub já existente na conta |

Gerados pelo Terraform (`random_password`): `JWT_SECRET` (64 caracteres) e o segredo de origem. Saídas: `cloudfront_domain`, `cloudfront_distribution_id`, `frontend_bucket`, `lambda_function_name`, `lambda_alias`, `backup_bucket`, `backup_role_arn`. O redirect do Google é `${public_base_url}/auth/federated/google/callback` (Rafael o cadastra no console do Google).

### Recursos Terraform

- **Frontend** (`frontend.tf`): bucket privado com `block_public_access`, criptografia padrão e `force_destroy=false`; política que permite `s3:GetObject` só à distribuição (condição `AWS:SourceArn`).
- **CloudFront** (`cdn.tf`): `aws_cloudfront_origin_access_control` para S3; origem S3 como padrão (`redirect-to-https`, política gerenciada `CachingOptimized`, `default_root_object=index.html`); fallback de SPA só no behavior S3, por uma CloudFront Function de `viewer-request` que reescreve para `/index.html` as URIs sem extensão de arquivo; **sem `custom_error_response`**, que valeria para a distribuição inteira e transformaria o 404 da API em 200 com HTML (FR-003); origem `lambda` com o domínio da Function URL (`https_only`) e `custom_header X-Origin-Secret`. Quatro `ordered_cache_behavior` (`/auth/*`, `/families*`, `/users/*`, `/actuator/*`; `/families*` sem a barra para cobrir também `POST /families`; prefixos levantados por Grep nos `@RequestMapping` e no proxy do Vite; controller novo com prefixo novo exige behavior novo): métodos todos, `CachingDisabled` e origin request policy `AllViewerExceptHostHeader` (cookies, query, `Authorization`; o Host da Function URL fica o da origem). `PriceClass_100`, certificado padrão do CloudFront, HTTP/2 e 3. Limite de 5 behaviors do ADR-002 respeitado (4 usados).
- **Lambda** (`lambda.tf`): ver abaixo.
- **SSM** (`ssm.tf`): `aws_ssm_parameter` `SecureString` (chave padrão da conta) em `/oraculum/prod/<nome>` para `db-url`, `db-username`, `db-password`, `jwt-secret`, `google-client-id`, `google-client-secret`, `origin-secret`. A Lambda lê os valores dos recursos (variáveis de ambiente, ADR-002); o SSM é a cópia canônica e o que a 024 consulta.
- **Budgets**: nenhum recurso. O budget `oraculum-mensal` (US$ 1, alertas por e-mail) já existe, criado à mão, e fica fora do Terraform (Grill Q8).
- **Backup** (`backup.tf`): bucket privado e criptografado, versionamento desligado, lifecycle de expiração em 30 dias no prefixo `backups/`; `aws_iam_openid_connect_provider` do GitHub (`token.actions.githubusercontent.com`), criado só quando a variável `github_oidc_provider_arn` está vazia (o provider é único por conta; com `EntityAlreadyExists`, informar o ARN existente), e a 024 reutiliza o mesmo provider; role assumível só por `repo:<github_repository>:ref:refs/heads/main` e `workflow_dispatch` da `main`, com `s3:PutObject` em `backups/*`. A 024 adiciona a role de deploy.

### Lambda

- **Ponto de entrada** (Q1): `backend/src/main/java/com/oraculum/backend/lambda/StreamLambdaHandler` com `aws-serverless-java-container-springboot3` 2.x (payload HTTP v2 da Function URL), contexto Spring criado em bloco estático. As dependências do adaptador e do runtime Lambda ficam no profile `lambda`, fora do classpath do modo local. Profile Maven `lambda`: gera `target/oraculum-lambda.zip` (classes na raiz e dependências em `lib/`, sem fat jar do Spring Boot). Handler: `com.oraculum.backend.lambda.StreamLambdaHandler::handleRequest`. Nenhuma consulta ao banco na inicialização (ADR-002); o Hikari já usa máximo de 2 conexões e `minimumIdle=0` em produção pelas variáveis abaixo.
- **Função**: runtime `java21`, `arm64`, 1024 MB, timeout 30 s, `publish=true`, `snap_start { apply_on = "PublishedVersions" }`, sem `reserved_concurrent_executions` (com a cota da conta em 10, a AWS recusa a reserva, que exige 100 livres; a cota já limita o custo), sem `vpc_config`. IAM: role de execução só com `AWSLambdaBasicExecutionRole`. Grupo de logs `/aws/lambda/<nome>` com retenção de 14 dias.
- **Alias** `live` aponta para a versão publicada; a **Function URL** é criada no alias (`qualifier=live`), `authorization_type=NONE`, com duas permissões públicas: `lambda:InvokeFunctionUrl` (`function_url_auth_type=NONE`) e `lambda:InvokeFunction` com `invoked_via_function_url=true`, exigidas juntas pela AWS para Function URL `NONE`. `lifecycle { ignore_changes }` só em `filename` e `source_code_hash` da função: depois da criação, o código é da 024. O alias `live` é criado na versão publicada pelo Terraform e tem `lifecycle { ignore_changes = [function_version] }`: depois da criação, quem move o alias é o deploy fora do Terraform (a 024 automatiza); assim um `apply` posterior nunca desfaz um deploy. Consequência: o passo 2 do apply (mudança de `FRONTEND_URL` e do redirect) atualiza só `$LATEST`; em seguida o roteiro publica e move o alias pela CLI (`aws lambda publish-version` e `aws lambda update-alias --name live --function-version <nova>`), o mesmo procedimento do envio manual do zip (`update-function-code`, `publish-version`, `update-alias`). Conferir `FRONTEND_URL` na versão apontada pelo alias.
- **Ambiente**: `DB_URL` (com `connectTimeout=10`), `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`, `FRONTEND_URL`, `GOOGLE_OIDC_CLIENT_ID`, `GOOGLE_OIDC_CLIENT_SECRET`, `GOOGLE_OIDC_REDIRECT_URI`, `ORIGIN_SECRET` (usado pela 024), `SPRING_DATASOURCE_HIKARI_MAXIMUM_POOL_SIZE=2`, `SPRING_DATASOURCE_HIKARI_MINIMUM_IDLE=0`, `JAVA_TOOL_OPTIONS=-XX:+TieredCompilation -XX:TieredStopAtLevel=1`. `/actuator/health` sem checagem do banco em produção: a propriedade `management.health.db.enabled` passa a ler a variável `MANAGEMENT_HEALTH_DB_ENABLED` (padrão `true` local; `false` na Lambda). A checagem de disco também fica desligada na Lambda (`MANAGEMENT_HEALTH_DISKSPACE_ENABLED=false`): `/var/task` é somente leitura e aparece com 0 bytes livres, o que deixava o health em DOWN.

### Backup

`.github/workflows/db-backup.yml`: gatilhos `schedule` (semanal) e `workflow_dispatch`; `permissions: id-token: write, contents: read`. Passos: `aws-actions/configure-aws-credentials` (role `backup_role_arn` e região em variáveis do repositório, não segredos), instalar `postgresql-client-17`, `pg_dump --format=custom` com a URL direta do Neon no segredo `NEON_DIRECT_URL`, enviar a `s3://<bucket>/backups/oraculum-<UTC>.dump` e falhar se o arquivo estiver vazio. Restauração documentada com `pg_restore`.

### CI

Job `terraform_validate` no `.github/workflows/ci.yml` (`hashicorp/setup-terraform`, `fmt -check -recursive`, `init -backend=false`, `validate`), executado quando o escopo é `full` (mudanças em `infra/` já classificam assim). Sem credenciais. Entra no gate: `terraform_validate` em `needs` do job `results`, em `fullJobs` (e no relatório) de `scripts/ci/check-results.mjs`, com testes em `scripts/ci/tests` e o mesmo `if` de escopo `full` dos demais jobs.

### Documentação e `.gitignore`

`docs/aws-infrastructure.md` (FR-011): pré-requisitos, bootstrap, preenchimento do `terraform.tfvars` local, apply em dois passos (1: `public_base_url=""`; 2: com a saída `cloudfront_domain`, que atualiza `$LATEST`; depois `publish-version` e `update-alias live` pela CLI, pois o alias ignora `function_version`; conferir `FRONTEND_URL` na versão do alias; o mesmo procedimento vale para cada envio do zip), tratamento de `EntityAlreadyExists` do OIDC, envio manual da SPA (`aws s3 sync` + invalidation) e do zip, migrations pelo endpoint direto (`FLYWAY_*`, 022), checagens, backup e restauração, destruição. `.gitignore`: `*.tfvars`, `.terraform/`, `*.tfstate*`.

## Testes e Validação

- Automático: `terraform fmt -check`, `validate` e `./mvnw -Plambda package` (zip contém handler e `lib/`); suítes de backend e Playwright inalteradas; um teste unitário do handler com uma requisição HTTP v2 de `/actuator/health`.
- Aceite pós-merge (Rafael, SC-002/SC-003; não bloqueia o merge, registrado em PR ou issue; antes do primeiro `apply`, o roteiro mostra os recursos e o custo estimado da ADR-002 para aprovação): `plan`/`apply` nos dois passos; `GET /users/me/notification-reads` sem cookie retorna 401 sem corpo HTML (o `SecurityConfig` responde 403 a caminho sem mapeamento, então 404 JSON não é critério; sem o behavior voltaria 200 com HTML do S3) e a rota SPA retorna 200 com HTML; SPA no S3; migrations; checar SPA, rota SPA, `/actuator/health`, login e cookies pela URL do CloudFront, acesso direto negado ao bucket, backup manual e dump no S3, budget `oraculum-mensal` intacto, segundo `plan` sem diferenças. O aceite do backup (SC-003) só roda com o workflow na `main`: `schedule` vale só no branch padrão e a trust policy aceita só `refs/heads/main`, mas o PR vai para `develop`. Até lá o backup fica pendente; a trust policy não é ampliada sem decisão do Rafael.
