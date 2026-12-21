#!/usr/bin/env bash
# Leva à produção a configuração da Lambda alterada pelo apply, sem publicar código novo.
# Uso: publish-config.sh <função>. Imprime só o resultado; a configuração tem segredos e nunca é impressa.
set -euo pipefail

function_name=${1:?função obrigatória}
query='{CodeSha256: CodeSha256, Config: {Environment: Environment, MemorySize: MemorySize, Timeout: Timeout,
  Runtime: Runtime, Handler: Handler, Role: Role, Architectures: Architectures, SnapStart: SnapStart.ApplyOn}}'

configuration() { # [--qualifier <alias>]
  aws lambda get-function-configuration --function-name "$function_name" "$@" --query "$query" --output json
}

latest=$(configuration)
live=$(configuration --qualifier live)
state=$(LATEST="$latest" LIVE="$live" node -e '
  const { isDeepStrictEqual } = require("node:util")
  const latest = JSON.parse(process.env.LATEST)
  const live = JSON.parse(process.env.LIVE)
  if (isDeepStrictEqual(latest.Config, live.Config)) console.log("same")
  else console.log(latest.CodeSha256 === live.CodeSha256 ? "publish" : "pending")
')

case "$state" in
  same)
    echo "sem mudança"
    ;;
  pending)
    echo "::warning::O código mais recente de $function_name não é o que está em produção; o alias live não foi movido." >&2
    echo "configuração pendente: rode o Deploy app"
    ;;
  publish)
    aws lambda wait function-updated --function-name "$function_name"
    version=$(aws lambda publish-version --function-name "$function_name" --query Version --output text)
    aws lambda wait published-version-active --function-name "$function_name" --qualifier "$version"
    aws lambda update-alias --function-name "$function_name" --name live --function-version "$version" >/dev/null
    echo "versão $version publicada"
    ;;
esac
