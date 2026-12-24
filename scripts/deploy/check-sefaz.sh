#!/usr/bin/env bash
# Confere se a Lambda de São Paulo alcança a SEFAZ-SP. Uso: check-sefaz.sh <função>.
# Só avisa: a SEFAZ derruba parte das conexões e pode estar fora do ar, o que não invalida o deploy.
set -euo pipefail

function_name=${1:?função obrigatória}
output=$(mktemp)
trap 'rm -f "$output"' EXIT

for attempt in 1 2 3 4 5 6 7 8; do
  # p=0 não é um cupom: a SEFAZ responde com redirecionamento para a página de consulta.
  if aws lambda invoke --region sa-east-1 --function-name "$function_name" --cli-binary-format raw-in-base64-out \
    --payload '{"url":"https://www.nfce.fazenda.sp.gov.br/qrcode?p=0"}' "$output" >/dev/null \
    && grep -q '"status":[23]' "$output"; then
    echo "SEFAZ-SP alcançada a partir de São Paulo (tentativa $attempt)."
    exit 0
  fi
  sleep "$((attempt < 4 ? attempt : 4))"
done
echo "::warning::A Lambda $function_name não alcançou a SEFAZ-SP em 8 tentativas; a importação de cupom pode falhar."
