#!/usr/bin/env bash
# Garante o bucket do estado do Terraform (oraculum-tfstate-<conta>) e imprime o nome.
# Com GITHUB_OUTPUT definido, grava também bucket=, account= e created=.
set -euo pipefail

account=$(aws sts get-caller-identity --query Account --output text)
bucket="oraculum-tfstate-${account}"

if aws s3api head-bucket --bucket "$bucket" 2>/dev/null; then
  echo "Bucket de estado já existe: $bucket" >&2
  created=false
else
  echo "Criando bucket de estado: $bucket" >&2
  created=true
  aws s3api create-bucket --bucket "$bucket" --region us-east-1 >&2
  aws s3api put-bucket-versioning --bucket "$bucket" --versioning-configuration Status=Enabled
  aws s3api put-bucket-encryption --bucket "$bucket" \
    --server-side-encryption-configuration '{"Rules":[{"ApplyServerSideEncryptionByDefault":{"SSEAlgorithm":"AES256"}}]}'
  aws s3api put-public-access-block --bucket "$bucket" \
    --public-access-block-configuration BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true
fi

if [ -n "${GITHUB_OUTPUT:-}" ]; then
  {
    echo "bucket=$bucket"
    echo "account=$account"
    echo "created=$created"
  } >> "$GITHUB_OUTPUT"
fi
echo "$bucket"
