# Solutions: Feature 054 - Deploy Workflow Stages

**Feature Branch**: `spec/054-deploy-workflow-stages`

**Inputs**: [spec.md](spec.md), [grill.md](grill.md)

## Decisão

Três arquivos em `.github/workflows/`, sem mudar API, app ou `infra/`. Os passos e scripts da 024 são redistribuídos em jobs.

| Arquivo | Nome | Disparo |
|---|---|---|
| `deploy.yml` | `Deploy` | `push` na `main` |
| `deploy-infra.yml` | `Deploy infra` | `workflow_dispatch` e `workflow_call` |
| `deploy-app.yml` | `Deploy app` | `workflow_dispatch` e `workflow_call` |

Todos com `permissions: id-token: write, contents: read`. Cada job faz o próprio checkout, instala só o que usa e, se falar com a AWS, assume a role por OIDC.

## Disparador (`deploy.yml`)

- Sem filtro `paths`: o GitHub olha só os primeiros 300 arquivos do diff, e um release pode passar disso.
- Job "Detectar áreas": `scripts/deploy/changed-areas.sh <before> <sha>` (checkout com `fetch-depth: 0`) usa `git diff --name-only --no-renames` e grava `infra=true|false` (`infra/**`) e `app=true|false` (`backend/**` ou `frontend/**`). Se `before` for zeros ou não existir, as duas são `true`. O resultado vai ao summary.
- Job `infra`: `uses: ./.github/workflows/deploy-infra.yml`, se `infra`.
- Job `app`: `uses: ./.github/workflows/deploy-app.yml`, `needs: [changes, infra]`, se `app`, `changes` terminou `success` e `infra` terminou `success` ou `skipped` (`!cancelled()` mais os resultados): a infra pulada não impede; com falha ou timeout, impede.
- Os dois recebem `secrets: inherit` e `called: true`; o app recebe também `zip_ready` = a infra rodou neste run.

## Concorrência

- `deploy.yml`: `group: deploy-production`, `cancel-in-progress: false`, segurando o grupo do começo ao fim.
- Nos dois reutilizáveis: `group: ${{ inputs.called && format('deploy-called-{0}', github.run_id) || 'deploy-production' }}`, `cancel-in-progress: false`. Disparados à mão, usam o mesmo grupo; chamados, usam outro, porque repetir o grupo do chamador dá deadlock.

## Jobs

Todo job com `needs` usa `!cancelled()` e exige `needs.<job>.result == 'success'` de cada um: a função de status impede que a infra pulada no chamador propague "skipped", e o resultado exigido barra o seguinte também quando o anterior estoura o `timeout-minutes` (termina `cancelled`, e `failure()` não o pega).

**Deploy infra**, em sequência:

1. **Checar configuração**: `check-config.sh infra`.
2. **Gerar zip da Lambda**: `./mvnw -B -Plambda -DskipTests package`; artifact `lambda-zip`, `retention-days: 3`.
3. **Bucket de estado**: `ensure-state-bucket.sh`, que passa a gravar também `created=true|false`; outputs `bucket`, `account`, `created`.
4. **Terraform apply**: baixa o artifact para `backend/target/`, `init`, `apply.sh` com os mesmos `TF_VAR_*`. O job usa secrets e não tem outputs: o GitHub descarta output que contenha o valor de um deles.
5. **Configuração da Lambda**: sem secrets; `read-outputs.sh` e `publish-config.sh <função>`.

**Deploy app**, em sequência:

1. **Checar configuração**: `check-config.sh app`.
2. **Gerar zip da Lambda**: os mesmos passos e artifact acima; com `zip_ready`, os passos são pulados (o job continua verde e o summary diz que reaproveitou).
3. **Ler a infra**: `read-outputs.sh`; os valores viram outputs do job. Vem antes das migrations para nada mudar se a infra não existir.
4. **Migrations no Neon**: `flyway:migrate`, como hoje.
5. **Publicar Lambda**: baixa o artifact, `publish-lambda.sh`; output `version`.
6. **Publicar frontend**: `npm ci`, build, `s3 sync --delete`, invalidação e espera, como hoje.
7. **Verificações finais**: `smoke.sh`, `check-sefaz.sh` e o resumo final.

## Scripts

- `check-config.sh <infra|app>`: guarda de ref igual; muda só a lista exigida. `app`: `AWS_DEPLOY_ROLE_ARN`, `AWS_REGION`, `NEON_DIRECT_JDBC_URL`, `NEON_USER`, `NEON_PASSWORD`. `infra`: a lista atual sem `NEON_DIRECT_JDBC_URL`. Sem argumento válido, falha.
- `read-outputs.sh` (novo): descobre a conta (`sts get-caller-identity`), roda `terraform init` com o bucket `oraculum-tfstate-<conta>` e lê os oito outputs que o `deploy.yml` atual lê, um por variável. `init` que falha ou output vazio encerra com erro e a mensagem "rode o Deploy infra". Grava em `GITHUB_OUTPUT`. Não cria bucket nem aplica.
- `publish-config.sh <função>` (novo): lê, com `get-function-configuration`, a configuração (`Environment`, `MemorySize`, `Timeout`, `Runtime`, `Handler`, `Role`, `Architectures`, `SnapStart.ApplyOn`) e o `CodeSha256` de `$LATEST` e do alias `live`. Configuração igual: não faz nada. Configuração e `CodeSha256` diferentes (rollback à mão, ou `publish-lambda.sh` que falhou depois do `update-function-code`): não publica nem move o alias, emite `::warning::`, imprime `configuração pendente: rode o Deploy app` e termina com sucesso, para não barrar o app que vem em seguida no mesmo run. Configuração diferente e mesmo código: espera a função, `publish-version` (devolve a versão já criada pelo `apply` se nada mudou desde ela), espera ficar ativa e move o alias. Imprime só o resultado (`sem mudança`, pendente ou a versão), nunca a configuração.

A role de deploy já tem `lambda:*` nas funções `oraculum-*`; nenhuma permissão nova.

## Summary

Cada job termina com um passo `if: always()` que escreve em `GITHUB_STEP_SUMMARY` uma linha "etapa: resultado" (ou "falhou"), sem segredos:

| Etapa | Detalhe |
|---|---|
| Configuração | completa |
| Zip | gerado ou reaproveitado |
| Bucket | criado ou existente |
| Apply | linhas `Resources: X added, Y changed, Z destroyed` (uma por passo do `apply.sh`) |
| Configuração da Lambda | sem mudança, versão publicada ou pendente (rodar o Deploy app) |
| Migrations | quantas aplicadas, ou nenhuma pendente |
| Lambda | versão publicada |
| Frontend | quantos arquivos enviados |
| Verificações | passaram |

Passos que filtram saída com `tee` usam `shell: bash` (com `pipefail`), para a falha do comando não ser engolida.

Ao fim: Deploy infra acrescenta `AWS_BACKUP_ROLE_ARN` e `BACKUP_BUCKET`; Deploy app, o bloco atual com URL, versão da Lambda e os dois redirects do Google.

## CI e testes

- `ci.yml`, job `deploy_scripts`: `actionlint` nos três arquivos e os testes novos na lista do `node --test`.
- `node:test` com `aws`, `terraform` e `git` falsos ou repositório temporário: `check-config.sh` por modo; `changed-areas.sh` (só infra, só app, as duas, nenhuma, `before` inválido); `read-outputs.sh` (sucesso, output vazio, `init` falhando); `publish-config.sh` (igual não publica; diferente com o mesmo código publica e move o alias; código diferente não move o alias e avisa; segredo não aparece na saída).
