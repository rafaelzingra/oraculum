#!/usr/bin/env bash
# Guarda do deploy: só a main, e todos os secrets e variáveis presentes (só os nomes ausentes são listados).
set -euo pipefail

if [ "${GITHUB_REF:-}" != "refs/heads/main" ]; then
  echo "Deploy só roda na main (ref atual: ${GITHUB_REF:-vazio})." >&2
  exit 1
fi

required=(
  AWS_DEPLOY_ROLE_ARN AWS_REGION NEON_POOLER_URL NEON_DIRECT_JDBC_URL
  NEON_USER NEON_PASSWORD GOOGLE_CLIENT_ID GOOGLE_CLIENT_SECRET GEMINI_API_KEY
  ALLOWED_EMAILS
)
missing=()
for name in "${required[@]}"; do
  if [ -z "${!name:-}" ]; then
    missing+=("$name")
  fi
done

if [ "${#missing[@]}" -gt 0 ]; then
  echo "Secrets ou variáveis ausentes: ${missing[*]}" >&2
  exit 1
fi
echo "Configuração completa."
