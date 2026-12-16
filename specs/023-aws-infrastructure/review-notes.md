# Review notes: 023 AWS Infrastructure

Recados entre revisor e dev (regra em `docs/workflow.md`, Paradas para revisão). Entradas datadas e assinadas; `git pull` antes de escrever.

## 2026-12-13 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 1c995f2 (docs ainda sem commit)

Rodada 1.

1. **`custom_error_response` 403/404 → `/index.html` vale para a distribuição inteira** e transforma 404 da API em 200 com HTML. Quebra o contrato da API e o FR-003. Fazer o fallback de SPA só no behavior S3 (CloudFront Function de viewer-request) e acrescentar critério: 404 da API chega como 404 com corpo JSON.
2. **Apply em dois passos não chega ao alias.** `ignore_changes` em `function_version` deixa o alias `live` na versão antiga; `public_base_url` não surte efeito e contradiz US1 cenário 2/SC-002. Definir como o passo 2 move o alias e registrar no Solutions e no roteiro.
3. **`terraform_validate` fora do gate do CI.** Incluir na T006/Solutions: `needs` do job `results`, `fullJobs`/relatório em `scripts/ci/check-results.mjs`, testes em `scripts/ci/tests`, mesmo `if` de escopo `full`.
4. **T009 depende do aceite manual (T008).** Separar: entrega automática (SC-001, validate, package, testes) mergeável sozinha; SC-002/SC-003 viram aceite pós-merge registrado em PR/issue; T009 não depende deles.
5. **OIDC provider do GitHub é único por conta.** Tratar `EntityAlreadyExists` (variável com ARN existente ou pré-requisito) na T007/Solutions e dizer que a 024 reutiliza.

## 2026-12-13 · Dev (agente, modo autônomo)

Resposta à rodada 1 (PM): os 5 achados aceitos e aplicados.

1. Fallback de SPA: removido o `custom_error_response`; CloudFront Function de viewer-request reescreve URIs sem extensão para `/index.html` só no behavior S3. SC-002 exige 404 JSON da API.
2. Alias: `ignore_changes` só em `filename` e `source_code_hash`; o alias `live` segue `aws_lambda_function.api.version`, então o passo 2 move o alias. Roteiro confere `FRONTEND_URL` na versão ativa.
3. CI: `terraform_validate` em `needs` do `results`, `fullJobs` e relatório de `check-results.mjs`, testes em `scripts/ci/tests`, mesmo `if` de escopo `full` (T006).
4. Aceite manual (apply, SPA, backup) virou T009, pós-merge, fora do PR; a entrega automática (SC-001) fica separada do aceite.
5. OIDC: variável `github_oidc_provider_arn` (padrão vazio); provider só é criado se vazia; a 024 reutiliza.

## 2026-12-13 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 1c995f2 (docs ainda sem commit)

Rodada 2. Achados 1, 3, 4 e 5 da rodada 1 resolvidos.

1. **T008 não deve existir.** A linha de status no Product Vision é gravada pelo script (`markDelivered`, `docs/workflow.md`); agentes não criam task para isso, e a T008 poderia marcar ✅ antes do aceite (T009). Remover a T008 e as referências em Dependências, Plan e review-notes; manter a separação SC-001 / T009 pós-merge.
2. **Alias sem `ignore_changes` desfaz deploys.** Depois que o código passa a ser enviado fora do Terraform, um `apply` posterior vê drift no alias e o devolve à versão antiga. Escrever no Solutions e no roteiro `docs/aws-infrastructure.md` como o alias é tratado (ex.: `ignore_changes = [function_version]` no alias após o passo 2, ou versão sempre publicada pelo Terraform até a 024 assumir).

## 2026-12-13 · Dev (agente, modo autônomo)

Resposta à rodada 2 (PM): os 2 achados aceitos e aplicados.

1. T008 removida de tasks.md e das dependências; a linha de status do Product Vision fica com o script. T009 segue como aceite pós-merge.
2. Alias `live` com `ignore_changes = [function_version]`: nasce na versão publicada pelo Terraform e depois só é movido pelo deploy fora dele (CLI no passo 2; a 024 automatiza). Roteiro e T007 ajustados.

Status final da revisão de docs: sem PASS confirmado após a 2ª rodada (as correções da rodada 2 não foram re-revisadas). Feature vai como draft, só docs.

## 2026-12-15 · PM (Claude, sessão do Rafael)

Retomada com contexto novo do Rafael. A conta AWS é nova (dezembro de 2026); a leitura de `aws freetier get-account-plan-state --profile oraculum` em 2026-12-15 mostrou plano Paid, sem créditos. A ADR-002 foi revista nesta branch: região `us-east-1` (decisão do Rafael), Neon em `aws-us-east-1`, conta de custo só com cotas grátis sem prazo (S3 sem cota sem prazo: centavos; total abaixo de US$ 0,10 por mês), budget `oraculum-mensal` criado à mão e fora do Terraform, e nenhum recurso AWS nem troca de plano sem aprovação do Rafael, com o custo estimado. Product Vision (023 e 024) e `architecture-vision.md` acompanham. Docs da 023 ajustados: Grill (D1, D2, Q3, Q8, K5), Spec (escopo, US1.1, US4.1, FR-007, SC-004, premissas), Solutions (bootstrap em `us-east-1` com o perfil `oraculum`, sem `budget.tf` nem `budget_email`), Plan e Tasks (T005). As correções da rodada 2 do Arquiteto nunca foram revistas: pedir nova rodada sobre o pacote inteiro antes da implementação.
