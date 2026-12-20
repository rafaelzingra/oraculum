# Review Notes: Feature 017 - Receipt Import

## 2026-12-19 — Dev

**Implementação:** o cliente distingue timeout de conexão (`CONNECT_TIMEOUT`), timeout esperando resposta (`RESPONSE_TIMEOUT`) e orçamento total esgotado (`TOTAL_TIMEOUT`). Os timeouts registram duração em milissegundos junto ao host, sem URL completa, chave do cupom ou HTML.

**Validação:** `node scripts/dev/test.mjs backend -- -Dtest=SefazClientTest` — 6 testes passaram.

Aguarda: Revisor

## 2026-12-19 — Dev

**Implementação:** aumentei o timeout de conexão de 3 s para 8 s após duas falhas `CONNECT_TIMEOUT` em produção em aproximadamente 3 s. O orçamento total de consulta continua em 10 s, e a mudança correspondente está registrada em [Solutions](solutions.md#consulta-à-sefaz-k1-k3).

**Validação:** `node scripts/dev/test.mjs backend -- -Dtest=SefazClientTest` — 6 testes passaram.

Aguarda: Revisor
