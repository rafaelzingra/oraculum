#!/usr/bin/env bash
# Lê os outputs da infra/ no estado do Terraform (init sem apply) e grava em GITHUB_OUTPUT.
set -euo pipefail

infra_dir="$(dirname "$0")/../../infra"

fail() {
  echo "$1 A infra não está pronta: rode o Deploy infra." >&2
  exit 1
}

account=$(aws sts get-caller-identity --query Account --output text)
terraform -chdir="$infra_dir" init -input=false -backend-config="bucket=oraculum-tfstate-${account}" >&2 \
  || fail "O terraform init falhou."

lines=()
for pair in \
  cloudfront_domain:cloudfront_domain \
  distribution_id:cloudfront_distribution_id \
  frontend_bucket:frontend_bucket \
  function_name:lambda_function_name \
  function_url:function_url \
  sefaz_function:sefaz_fetch_function_name \
  backup_role_arn:backup_role_arn \
  backup_bucket:backup_bucket; do
  output=${pair#*:}
  value=$(terraform -chdir="$infra_dir" output -raw "$output") || fail "Output $output ausente."
  # Com o estado vazio, o Terraform pode imprimir um aviso no lugar do valor e terminar com sucesso.
  if [ -z "$value" ] || [[ "$value" == *[[:space:]]* ]]; then
    fail "Output $output vazio."
  fi
  lines+=("${pair%%:*}=$value")
done

printf '%s\n' "${lines[@]}" >> "${GITHUB_OUTPUT:-/dev/stdout}"
