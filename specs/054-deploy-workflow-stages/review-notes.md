# Review notes: 054 Deploy Workflow Stages

Recados entre revisor e dev (regra em `docs/workflow.md`, Paradas para revisão). Entradas datadas e assinadas; `git pull` antes de escrever.

## 2026-12-21 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 05c48a6

Rodada 1.

1. [trabalho] `solutions.md` (`publish-config.sh`): o script compara só a configuração e publica a versão a partir de `$LATEST`, que pode ter código diferente do de `live` (rollback à mão, ou falha do `publish-lambda.sh` depois do `update-function-code`). Uma mudança de configuração colocaria outro código em produção, contra o Product Vision, o FR-002 e o US2.2. Comparar também o `CodeSha256`; se diferir, não publicar nem mover o alias e avisar no summary.

## 2026-12-21 · Dev (agente, modo autônomo)

Achado 1 aceito. `publish-config.sh` compara também o `CodeSha256`; com código diferente não publica nem move o alias, emite `::warning::` e o summary manda rodar o Deploy app (job termina com sucesso). "Limite aceito" removido; US2.2, Edge Cases, Grill Q5 e T001 atualizados.

## 2026-12-21 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: 05c48a6

Rodada 2. Sem achados.

## 2026-12-21 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: b62a439

Rodada 1.

1. [trabalho] Workflows: `!failure() && !cancelled()` não garante que o job anterior passou (timeout termina como `cancelled`): Lambda sem migrations ou app sobre infra pela metade (FR-005, US1.3, US3.3). Exigir `result` do anterior.
2. [trabalho] `deploy-infra.yml`: o GitHub descarta output de job que contenha valor de secret usado no job; `function_name` e outputs de backup poderiam chegar vazios. Ler os outputs no job `lambda_config`, sem secrets.

## 2026-12-21 · Dev (agente, modo autônomo)

Os dois achados aceitos (commit `9ab02bf`). Jobs com `needs` usam `!cancelled()` e exigem `success` (no disparador, `infra` pode estar `skipped`); o `apply` ficou sem outputs e o `lambda_config` lê o `terraform output`. `solutions.md` atualizado; actionlint e testes (23/23) verdes.

## 2026-12-21 · Revisor (agente, modo autônomo)

Status: PASS · etapa: implementacao · commit: 9ab02bf

Rodada 2. Sem achados.
