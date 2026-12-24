#!/usr/bin/env bash
# Bootstrap único (fora do Terraform): provider OIDC do GitHub e a role que o workflow de deploy (Feature 024) assume.
# Idempotente: o que já existe é mantido, e a trust e a política da role são regravadas.
# Uso: AWS_PROFILE=oraculum bash infra/bootstrap/github-oidc.sh [owner/repo]
set -euo pipefail

REPO="${1:-rafaelzingra/oraculum}"
ROLE="oraculum-github-deploy"
export AWS_REGION=us-east-1
ACCOUNT=$(aws sts get-caller-identity --query Account --output text)
PROVIDER_ARN="arn:aws:iam::${ACCOUNT}:oidc-provider/token.actions.githubusercontent.com"
# Repositórios com "immutable subject" mandam o sub com IDs (repo:owner@id/repo@id); a trust aceita os dois formatos.
IMMUTABLE_PREFIX=${GITHUB_SUB_PREFIX:-$(gh api "repos/${REPO}/actions/oidc/customization/sub" --jq .sub_claim_prefix 2>/dev/null || true)}
SUBJECTS="\"repo:${REPO}:ref:refs/heads/main\""
if [ -n "$IMMUTABLE_PREFIX" ] && [ "$IMMUTABLE_PREFIX" != "repo:${REPO}" ]; then
  SUBJECTS="$SUBJECTS, \"${IMMUTABLE_PREFIX}:ref:refs/heads/main\""
fi

if aws iam get-open-id-connect-provider --open-id-connect-provider-arn "$PROVIDER_ARN" >/dev/null 2>&1; then
  echo "Provider OIDC já existe: $PROVIDER_ARN"
else
  # A AWS valida o certificado do GitHub pela própria CA; o thumbprint é exigido pela API, mas não é usado.
  aws iam create-open-id-connect-provider --url https://token.actions.githubusercontent.com \
    --client-id-list sts.amazonaws.com --thumbprint-list 6938fd4d98bab03faadb97b34396831e3780aea1 >/dev/null
  echo "Provider OIDC criado: $PROVIDER_ARN"
fi

# Só a main do repositório assume a role (deploy no merge em main e disparo manual a partir dela).
TRUST=$(cat <<EOF
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Principal": { "Federated": "${PROVIDER_ARN}" },
    "Action": "sts:AssumeRoleWithWebIdentity",
    "Condition": {
      "StringEquals": {
        "token.actions.githubusercontent.com:aud": "sts.amazonaws.com",
        "token.actions.githubusercontent.com:sub": [${SUBJECTS}]
      }
    }
  }]
}
EOF
)

# O que o Terraform da 023 e o deploy precisam, limitado aos recursos oraculum-* onde a API permite.
POLICY=$(cat <<EOF
{
  "Version": "2012-10-17",
  "Statement": [
    { "Sid": "Identity", "Effect": "Allow", "Action": "sts:GetCallerIdentity", "Resource": "*" },
    { "Sid": "Buckets", "Effect": "Allow", "Action": "s3:*",
      "Resource": ["arn:aws:s3:::oraculum-*", "arn:aws:s3:::oraculum-*/*"] },
    { "Sid": "CloudFront", "Effect": "Allow", "Action": "cloudfront:*", "Resource": "*" },
    { "Sid": "Lambda", "Effect": "Allow", "Action": "lambda:*",
      "Resource": ["arn:aws:lambda:us-east-1:${ACCOUNT}:function:oraculum-*",
        "arn:aws:lambda:sa-east-1:${ACCOUNT}:function:oraculum-*"] },
    { "Sid": "LambdaRead", "Effect": "Allow", "Action": ["lambda:GetAccountSettings", "lambda:ListFunctions"], "Resource": "*" },
    { "Sid": "Logs", "Effect": "Allow", "Action": "logs:*",
      "Resource": ["arn:aws:logs:us-east-1:${ACCOUNT}:log-group:/aws/lambda/oraculum-*",
        "arn:aws:logs:sa-east-1:${ACCOUNT}:log-group:/aws/lambda/oraculum-*"] },
    { "Sid": "LogsRead", "Effect": "Allow", "Action": "logs:DescribeLogGroups", "Resource": "*" },
    { "Sid": "Parameters", "Effect": "Allow", "Action": "ssm:*",
      "Resource": ["arn:aws:ssm:us-east-1:${ACCOUNT}:parameter/oraculum/*"] },
    { "Sid": "ParametersRead", "Effect": "Allow", "Action": "ssm:DescribeParameters", "Resource": "*" },
    { "Sid": "Roles", "Effect": "Allow",
      "Action": ["iam:GetRole", "iam:CreateRole", "iam:DeleteRole", "iam:UpdateRole", "iam:UpdateAssumeRolePolicy",
        "iam:TagRole", "iam:UntagRole", "iam:ListRoleTags", "iam:PassRole",
        "iam:GetRolePolicy", "iam:PutRolePolicy", "iam:DeleteRolePolicy", "iam:ListRolePolicies",
        "iam:AttachRolePolicy", "iam:DetachRolePolicy", "iam:ListAttachedRolePolicies", "iam:ListInstanceProfilesForRole"],
      "Resource": ["arn:aws:iam::${ACCOUNT}:role/oraculum-*"] },
    { "Sid": "DenySelf", "Effect": "Deny",
      "Action": ["iam:UpdateAssumeRolePolicy", "iam:PutRolePolicy", "iam:DeleteRolePolicy", "iam:AttachRolePolicy", "iam:DeleteRole"],
      "Resource": ["arn:aws:iam::${ACCOUNT}:role/${ROLE}"] },
    { "Sid": "OidcRead", "Effect": "Allow", "Action": ["iam:GetOpenIDConnectProvider", "iam:ListOpenIDConnectProviders"], "Resource": "*" }
  ]
}
EOF
)

if aws iam get-role --role-name "$ROLE" >/dev/null 2>&1; then
  aws iam update-assume-role-policy --role-name "$ROLE" --policy-document "$TRUST"
  echo "Role já existia: trust atualizada."
else
  aws iam create-role --role-name "$ROLE" --assume-role-policy-document "$TRUST" \
    --description "Deploy do Oraculum pelo GitHub Actions (main)" --tags Key=project,Value=oraculum >/dev/null
  echo "Role criada."
fi
aws iam put-role-policy --role-name "$ROLE" --policy-name deploy --policy-document "$POLICY"

echo "AWS_DEPLOY_ROLE_ARN=arn:aws:iam::${ACCOUNT}:role/${ROLE}"
echo "github_oidc_provider_arn=${PROVIDER_ARN}"
