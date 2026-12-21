# Review Notes: Feature 017 - Receipt Import

## 2026-12-19 — Dev

**Implementação:** o cliente distingue timeout de conexão (`CONNECT_TIMEOUT`), timeout esperando resposta (`RESPONSE_TIMEOUT`) e orçamento total esgotado (`TOTAL_TIMEOUT`). Os timeouts registram duração em milissegundos junto ao host, sem URL completa, chave do cupom ou HTML.

**Validação:** `node scripts/dev/test.mjs backend -- -Dtest=SefazClientTest` — 6 testes passaram.

Aguarda: Revisor

## 2026-12-19 — Dev

**Implementação:** aumentei o timeout de conexão de 3 s para 8 s após duas falhas `CONNECT_TIMEOUT` em produção em aproximadamente 3 s. O orçamento total de consulta continua em 10 s, e a mudança correspondente está registrada em [Solutions](solutions.md#consulta-à-sefaz-k1-k3).

**Validação:** `node scripts/dev/test.mjs backend -- -Dtest=SefazClientTest` — 6 testes passaram.

Aguarda: Revisor

## 2026-12-21 — Dev

**Causa das falhas em produção:** a SEFAZ-SP derruba conexões de fora do Brasil, e o backend roda em `us-east-1`. As duas entradas anteriores tratavam o sintoma: o timeout nunca foi a causa. Medições em [Solutions](solutions.md#consulta-à-sefaz-k1-k3).

**Implementação:** GET por uma Lambda em São Paulo (`infra/sefaz-fetch`) e repetição com espera crescente no `SefazClient`, porque a SEFAZ também derruba parte das conexões do Brasil. O Solutions e a ADR-002 foram atualizados; o Rafael aprovou a Lambda em `sa-east-1`.

**Validação:** 451 testes de backend, 499 do Playwright e 38 de scripts e função passando. Falta o aceite com cupom real em produção, depois do release.

Aguarda: Revisor

## 2026-12-21 — Revisor (agente)

Status: CONCERNS · etapa: implementacao · commit: 7c67e60

1. [trabalho] A checagem de IP privado do backend não protege a conexão aberta pela função em São Paulo; o Solutions diz que sim.
2. [trabalho] Falha passageira ao chamar a função (rede, 429, 5xx) é tratada como configuração e não é repetida.
3. [trabalho] Sem teste: escolha do transporte, montagem da chamada, limites da função e interrupção da espera.
4. [decisão do Rafael] O deploy exige a role com `sa-east-1` e o STS liberado pela SCP nessa região.

## 2026-12-21 — Dev

1. Solutions corrigido: em produção a proteção é a allowlist fixa da função, com `https`, porta 443 e certificado válido.
2. Corrigido: rede, 429 e 5xx são repetidos; permissão negada, função inexistente e função quebrada, não.
3. Testes acrescentados para os quatro casos.
4. Resolvido: com aprovação do Rafael, a role `oraculum-github-deploy` ganhou `sa-east-1` para `oraculum-*`; o `sts:GetCallerIdentity` respondeu nessa região com a SCP atual.

**Validação:** 455 testes de backend, 6 da função, Checkstyle e Spotless.

Aguarda: Revisor

## 2026-12-21 — Revisor (agente)

Status: PASS · etapa: implementacao · commit: 2acd5e5

Rodada 2: os quatro achados estão resolvidos. Observação sem achado: erro de credencial do SDK também termina como `NETWORK`, com aviso próprio no log; o texto de `docs/aws-infrastructure.md` foi ajustado. Falta o aceite com cupom real em produção.
