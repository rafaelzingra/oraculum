#!/usr/bin/env bash
# Publica o zip na Lambda e move o alias live. Uso: publish-lambda.sh <função> <zip>. Imprime a versão publicada.
set -euo pipefail

function_name=${1:?função obrigatória}
zip_path=${2:?zip obrigatório}

aws lambda update-function-code --function-name "$function_name" --zip-file "fileb://$zip_path" >/dev/null
aws lambda wait function-updated --function-name "$function_name"
version=$(aws lambda publish-version --function-name "$function_name" --query Version --output text)
aws lambda wait published-version-active --function-name "$function_name" --qualifier "$version"
aws lambda update-alias --function-name "$function_name" --name live --function-version "$version" >/dev/null
echo "$version"
