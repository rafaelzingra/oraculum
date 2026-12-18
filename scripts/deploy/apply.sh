#!/usr/bin/env bash
# Terraform apply da infra/ em dois passos sem intervenção: o domínio do CloudFront só existe depois do
# primeiro apply e a Lambda o recebe em public_base_url. Rodar em infra/, depois do init.
# Valores via TF_VAR_* no ambiente.
set -euo pipefail

domain=$(terraform output -raw cloudfront_domain 2>/dev/null || true)

if [ -z "$domain" ]; then
  echo "Infraestrutura nova: primeiro apply com public_base_url vazio." >&2
  TF_VAR_public_base_url="" terraform apply -auto-approve -input=false
  domain=$(terraform output -raw cloudfront_domain)
fi

echo "Apply com public_base_url=https://$domain" >&2
TF_VAR_public_base_url="https://$domain" terraform apply -auto-approve -input=false
