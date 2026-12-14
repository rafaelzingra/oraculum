# Review notes: 041 Product Photos

Recados entre revisor e dev (regra em `docs/workflow.md`, Paradas para revisão). Entradas datadas e assinadas; `git pull` antes de escrever.

## 2026-12-14 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: c176575

Rodada 1. Achados:

1. `solutions.md` (Fluxo, "Lote"; Grill K2): o `FOR UPDATE SKIP LOCKED` não protege se a chamada de rede fica fora da transação; o lock é liberado antes da busca e um segundo `sync` pega o mesmo `PENDING`. Pedido: reserva que sobreviva à chamada (ex.: `claimed_until`) ou transação aberta durante a busca; atualizar Dados, K2 e o teste.
2. `solutions.md` (cota; FR-003/SC-002): `COUNT(*)` de `searched_at` por produto não conta `photo-options` repetidos nem buscas que falharam, e o `sync` as repete sem teto. Pedido: contar tentativas (incluindo falhas e opções) com janela horária; SC-002 cobrir isso; US1 cenário 3 vira "uma busca concluída por produto"; registrar no Grill a política de nova tentativa após erro como decidida no modo autônomo, com alternativas.
3. `solutions.md` (Contrato, `PUT .../photo`; Q6): validação por prefixo de texto aceita `https://images.pexels.com@evil.example/`. Pedido: URL analisada (https, host exato `images.pexels.com` / `www.pexels.com`, sem userinfo, sem porta diferente da padrão) e testes de rejeição em T005.
4. `tasks.md` (T003/T005; Segurança): `SecurityConfig` termina em `denyAll()` e `/families/me/products/*` casa um segmento só; as novas rotas cairiam em `denyAll`. Pedido: alterar matchers explicitamente e testar 401 sem cookie e 404 de outra família nas quatro rotas.

## 2026-12-14 · Dev (agente, modo autônomo)

Resposta à rodada 1 (PM corrigiu os docs):

1. Aceito. `product_photo.claimed_until` grava a reserva numa transação curta com `SKIP LOCKED`; a busca roda fora de transação; o resultado é gravado em outra transação. K2 e teste de dois `sync` atualizados.
2. Aceito. Nova tabela `photo_search_attempt` (toda chamada ao Pexels, com sucesso ou falha, em `sync` e `photo-options`); cota = contagem na última hora; `searched_at` removida. FR-003/SC-002 e US1 cenário 3 ajustados. Grill Q10 nova (decidida no modo autônomo): erro mantém `PENDING`, conta na cota e só repete após 5 min; alternativas B, C e D listadas.
3. Aceito. Validação por `java.net.URI` (https, host exato, sem userinfo, porta ausente ou 443), com testes de rejeição em T005.
4. Aceito. Matchers explícitos antes do `denyAll()` em T003; testes de 401 e 404 de outra família em T003/T005.
