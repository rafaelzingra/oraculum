#!/usr/bin/env bash
# shellcheck disable=SC2329  # as checagens são chamadas por run_check
# Checagens pós-deploy. Uso: smoke.sh <url-do-site> <function-url> <url-do-bucket-s3>
# Cada checagem é repetida a cada SMOKE_INTERVAL segundos (padrão 10) por até SMOKE_TIMEOUT (padrão 180):
# cold start da Lambda e propagação do CloudFront. Falha se qualquer uma não passar.
set -uo pipefail

site=${1:?url do site obrigatória}
function_url=${2:?function url obrigatória}
bucket_url=${3:?url do bucket obrigatória}
site=${site%/}
function_url=${function_url%/}
interval=${SMOKE_INTERVAL:-10}
timeout=${SMOKE_TIMEOUT:-180}

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

# fetch <url>: grava $work/headers e $work/body; imprime o status (000 se a conexão falhar).
fetch() {
  curl -sS -o "$work/body" -D "$work/headers" -w '%{http_code}' --max-time 20 "$@" 2>/dev/null || true
}

html_page() { # <path>
  local status
  status=$(fetch "$site$1")
  [ "$status" = "200" ] && grep -qi '^content-type:.*text/html' "$work/headers"
}

health_up() {
  local status
  status=$(fetch "$site/actuator/health")
  [ "$status" = "200" ] && grep -q '"status":"UP"' "$work/body"
}

unauthenticated_api() {
  local status
  status=$(fetch "$site/users/me/notification-reads")
  [ "$status" = "401" ] && ! grep -qi '<html' "$work/body"
}

# POST na raiz de um prefixo (ex.: POST /families) precisa chegar à Lambda: sem cookie, o Spring responde
# 401/403 sem HTML; se cair no behavior do S3, quem responde é o próprio CloudFront, com HTML. O header
# X-Cache não ajuda: o CloudFront marca "Error from cloudfront" também nos 4xx que vêm da Lambda.
api_post_reaches_lambda() { # <path>
  local status
  status=$(fetch -X POST -H "Origin: $site" -H 'Content-Type: application/json' -d '{}' "$site$1")
  [[ "$status" =~ ^40[13]$ ]] && ! grep -qi '^content-type:.*text/html' "$work/headers"
}

forbidden() { # <url>
  [ "$(fetch "$1")" = "403" ]
}

failed=0
run_check() { # <descrição> <função> [args]
  local description=$1 deadline
  shift
  deadline=$((SECONDS + timeout))
  while true; do
    if "$@"; then
      echo "ok: $description"
      return 0
    fi
    if [ "$SECONDS" -ge "$deadline" ]; then
      echo "FALHOU: $description" >&2
      failed=1
      return 1
    fi
    sleep "$interval"
  done
}

run_check "GET / responde 200 com HTML" html_page /
run_check "GET /login responde 200 com HTML" html_page /login
run_check "GET /actuator/health responde UP" health_up
run_check "API sem cookie responde 401 sem HTML" unauthenticated_api
run_check "POST /families chega à Lambda" api_post_reaches_lambda /families
run_check "Function URL direta sem o header responde 403" forbidden "$function_url/actuator/health"
run_check "URL direta do bucket S3 responde 403" forbidden "$bucket_url"

exit "$failed"
