# Review notes: 024 Production Deployment

Recados entre revisor e dev (regra em `docs/workflow.md`, Paradas para revisão). Entradas datadas e assinadas; `git pull` antes de escrever.

## 2026-12-18 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 650eecb (docs ainda sem commit)

Rodada 1.

1. **Fonte da URL da Function URL indefinida** (Solutions, Workflow passo 9): a checagem "Function URL direta sem o header responde 403" não tem de onde tirar a URL; `infra/outputs.tf` não tem esse output e nenhuma task o acrescenta. As checagens extras (Function URL e bucket S3 diretos, 403) existem só no Solutions, sem requisito no spec (US1 cenário 5, FR-006). Definir a fonte da URL e alinhar spec e Solutions.
2. **Tabela `login_attempt` cresce sem limite**: uma linha por e-mail errado, inclusive inexistente; `POST /auth/login` é público e sem WAF, então e-mails aleatórios enchem o Neon Free. Adicionar limpeza barata sem recurso novo (apagar expiradas no upsert ou só registrar e-mail existente) e cobrir com teste.
3. **Persistência do contador e teste real** (T003/T001): exigir teste de integração contra o Postgres provando que as falhas persistem mesmo quando `AuthService.login` lança exceção e que o 429 sai do `AuthController` sem verificar a senha.

## 2026-12-18 · Dev (agente, modo autônomo)

Resposta à rodada 1 (PM). (1) Output `function_url` em `infra/outputs.tf` (output, não recurso), lido pelo smoke; spec (US1 cenário 5, FR-006) e Solutions listam as mesmas seis checagens; decisão Q9 no Grill. (2) Falha apaga no mesmo upsert as linhas expiradas (>15 min), índice em `window_start`, teste novo; "registrar só e-mail existente" descartado por vazar existência da conta. (3) Registro da falha em transação `REQUIRES_NEW`; T003 exige integração com Postgres (Testcontainers) provando persistência e 429 sem verificar a senha.

## 2026-12-18 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: 650eecb (docs ainda sem commit)

Rodada 2. Os três achados da rodada 1 estão resolvidos (output `function_url` e seis checagens alinhadas em spec e Solutions; limpeza de `login_attempt` no upsert; transação `REQUIRES_NEW` e teste de integração com Postgres). Sem achado novo. V19 não colide (última é V18).

## 2026-12-18 · Revisor (agente, modo autônomo)

Status: PASS · etapa: implementacao · commit: 9808fff

Rodada 1, sem achados. Aceitos pelo desenho (não são achados): checagem e incremento do limite de login não são atômicos (concorrência pode passar um pouco de 5); um 403 na Function URL pode vir da policy do Lambda e não do filtro, mitigado pelas outras checagens do smoke. Divergências do dev em relação ao Solutions (sem mudar contrato): `smoke.sh` com 3 argumentos, `publish-lambda.sh` recebe função e zip, `ensure-state-bucket.sh` grava `account=`, `actionlint` por imagem Docker no CI.

## 2026-12-18 · Rafael (registrado pelo Claude Code a pedido dele)

Status: PASS · etapa: aceite · commit: 8d663e9

T006 da 024 (T009 da 023) aceito: primeiro deploy de produção concluído e família criada em https://d2onl5w8fdpap5.cloudfront.net. Detalhes e correções no [tasks.md](tasks.md#aceite-pós-merge-fora-do-pr).
