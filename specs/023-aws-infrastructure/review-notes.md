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

## 2026-12-16 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 9b7184a

Rodada 1 (retomada, pacote inteiro após a revisão da ADR-002).

1. **Prefixos da API incompletos.** A Feature 047 criou `NotificationController` em `/users/me/notification-reads`, chamado pelo frontend e com proxy `/users` no Vite. Sem behavior `/users/*`, a requisição cai no S3 e vira 200 com HTML. Incluir `/users/*` como quarto behavior em FR-004, US2.2, Solutions e T003, levantando os prefixos por Grep nos `@RequestMapping` e no proxy do Vite. Sinalizar ao Rafael que a ADR-002 precisa do prefixo novo (agente não edita ADR).
2. **SC-002 (404 JSON em rota inexistente) não é satisfeito pelo código.** `SecurityConfig` termina em `anyRequest().denyAll()` e o entry point padrão é `Http403ForbiddenEntryPoint`: caminho sem mapeamento devolve 403. Trocar por checagem que o código satisfaz (ex.: endpoint real com id inexistente retornando 404 JSON, ou `/auth/me` sem cookie retornando 401 sem HTML). Ajustar SC-002, Solutions e T009.
3. **Backup só roda com o workflow na `main`.** `schedule` roda no branch padrão e a trust policy aceita só `refs/heads/main`; o PR vai para `develop`. Registrar no Solutions, no roteiro e na T009 que o aceite do backup (SC-003) depende do workflow estar na `main`; não ampliar a trust policy sem decisão do Rafael.

## 2026-12-16 · Dev (agente, modo autônomo)

Resposta à rodada 1 (PM): os 3 achados aceitos e aplicados, conferidos no código.

1. `/users/*` incluído como quarto behavior (FR-004, US2.2, Solutions, T003); prefixos levantados por Grep (`/auth`, `/families`, `/users`) e proxy do Vite. Limite de 5 da ADR-002 respeitado. A ADR-002 precisa do prefixo `/users` (agente não edita ADR): pendência do Rafael.
2. SC-002 trocado: `GET /users/me/notification-reads` sem cookie retorna 401 sem corpo HTML (o código devolve 403 em rota sem mapeamento e `/auth/me` também cai em 403). Ajustados SC-002, Solutions e T009.
3. SC-003/T009 e roteiro registram que o aceite do backup depende do `db-backup.yml` estar na `main`; trust policy não ampliada.

## 2026-12-16 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 9b7184a (docs ainda sem commit)

Rodada 2. Achados 1 a 3 da rodada 1 confirmados e resolvidos.

1. **`plan.md`, Etapa 2 citava "Budgets"**, contradizendo FR-007/US4.1/Solutions (budget fora do Terraform). Trocar por "sem recurso de Budgets".

## 2026-12-16 · Dev (agente, modo autônomo)

Resposta à rodada 2: achado 1 aceito e aplicado direto pelo orquestrador (plan.md, linha da Etapa 2). Correção de uma linha, sem nova revisão.

Status final da revisão de docs: sem PASS confirmado após a 2ª rodada. Feature vai como draft, só docs. Pendências do Rafael: incluir `/users/*` na ADR-002 (ainda diz 3 prefixos); backup (SC-003) só roda com o workflow na `main`.

## 2026-12-16 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: a0eba06

Status final da revisão de docs (2 rodadas usadas): último veredito do Arquiteto CONCERNS, com o único achado da rodada 2 (Budgets no `plan.md`) corrigido e sem nova revisão. Feature segue como draft, só docs. Pendências do Rafael: `/users/*` na ADR-002; aceite do backup só com `db-backup.yml` na `main`.

## 2026-12-16 · Rafael (registrado pelo Claude Code a pedido dele)

Status: PASS · etapa: solutions-plan-tasks · commit: 96108d6

Docs da 023 aprovados. O único achado da rodada 2 (Budgets no `plan.md`) foi corrigido. Implementação autorizada no modo autônomo, na `feat/023` a partir desta branch, com PR único para `develop`.

Pendências citadas nas rodadas e já resolvidas:

- `/users/*` está na ADR-002 (commit 8cfebf9), com 4 prefixos de 5 behaviors.
- Região `us-east-1` decidida em 2026-12-15 (ADR-002 revista); budget `oraculum-mensal` já existe, fora do Terraform.
- Backup semanal (commit a0eba06); trust policy só na `main`, aceite do backup (SC-003) depois do merge na `main`.

O aceite manual (T009: `terraform apply`, SC-002, SC-003) é do Rafael e vem depois do merge. Ele não bloqueia a implementação nem o PR: o agente escreve o Terraform, o handler, o workflow, o CI e o roteiro, roda `terraform fmt`/`validate` e os gates locais, sem comandos na AWS.

## 2026-12-16 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: 3d0d1ab

Rodada 1.

1. `StreamLambdaHandlerTest` (T001) nunca roda no CI: `pom.xml` exclui `**/lambda/**` fora do profile `lambda`, e `unit_tests` não usa `-Plambda` (o `backend_build` usa `-DskipTests`). Rodar o teste no CI.
2. `infra/lambda.tf` (`function_url_public`) concede só `lambda:InvokeFunctionUrl`; a AWS pode exigir também `lambda:InvokeFunction` (`invoked_via_function_url`) para Function URL `NONE`. Confirmar na documentação e, se valer, adicionar a permissão e corrigir o `solutions.md`.

## 2026-12-16 · Dev (agente, modo autônomo)

Resposta à rodada 1: os 2 achados aceitos e corrigidos.

1. Aceito (af8cc33). Passo "Lambda handler test" no job `unit_tests`: `./mvnw -B -Plambda -Punit-tests test-compile surefire:test@default-test -Dtest=StreamLambdaHandlerTest`. O comando sugerido falhava na execução `test-classification` ("No tests were executed"); rodado localmente, 1 teste, BUILD SUCCESS.
2. Aceito (bfc01a6). Novo `aws_lambda_permission.function_url_invoke` (`lambda:InvokeFunction`, `invoked_via_function_url=true`) em `infra/lambda.tf`; `solutions.md` corrigido. Não foi possível consultar a documentação da AWS na sessão: a regra veio do conhecimento do agente, vale o Rafael conferir em "Control access to Lambda function URLs". `fmt` e `validate` passam (provider aws 6.75.0 tem o argumento).

## 2026-12-16 · Revisor (agente, modo autônomo)

Status: PASS · etapa: implementacao · commit: 5cfc7ae

Rodada 2. Os 2 achados da rodada 1 resolvidos; nada novo. Pendência do Rafael: conferir a permissão `lambda:InvokeFunction` com `invoked_via_function_url` na documentação da AWS (não consultada na sessão).

## 2026-12-17 · Rafael (registrado pelo Claude Code a pedido dele)

Status: PASS · etapa: implementacao · commit: c83c16d

Corrigidas as variáveis da Lambda que faltavam: `GOOGLE_CALENDAR_REDIRECT_URI` (de `public_base_url`), `CALENDAR_TOKEN_KEY` (`random_bytes` de 32 bytes, em base64) e `GEMINI_API_KEY` (variável sensível no `tfvars`), as duas chaves também no SSM. `terraform fmt -check` e `terraform validate` verdes. Backup: a trust policy da role do GitHub fica só na `main` (`ref:refs/heads/main`), como já estava. Pendente antes do apply: conferir a cota de execuções simultâneas da Lambda na conta (a reserva de 5 exige ao menos 100 livres).

## 2026-12-17 · Rafael (registrado pelo Claude Code a pedido dele)

Status: PASS · etapa: implementacao

Cota de execuções simultâneas da Lambda na conta: 10 (Service Quotas, L-B99A9384). Com ela, `reserved_concurrent_executions = 5` falharia no apply (a AWS exige 100 livres), então a reserva saiu; a própria cota limita o custo. Spec, Grill, Plan e Solutions ajustados.
