#!/usr/bin/env bash
# Diz quais áreas mudaram entre dois commits. Uso: changed-areas.sh <before> <sha>.
# Grava infra=true|false e app=true|false; sem um before válido, as duas são true.
set -euo pipefail

before=${1:?commit anterior obrigatório}
sha=${2:?commit atual obrigatório}

if [[ "$before" =~ ^0+$ ]] || ! git cat-file -e "$before^{commit}" 2>/dev/null; then
  infra=true
  app=true
else
  files=$(git -c core.quotePath=false diff --name-only --no-renames "$before" "$sha")
  infra=false
  app=false
  if grep -q '^infra/' <<< "$files"; then infra=true; fi
  if grep -qE '^(backend|frontend)/' <<< "$files"; then app=true; fi
fi

printf 'infra=%s\napp=%s\n' "$infra" "$app" | tee -a "${GITHUB_OUTPUT:-/dev/null}"
