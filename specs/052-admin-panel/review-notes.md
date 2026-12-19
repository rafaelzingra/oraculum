# Review notes: 052 Admin Panel

Recados entre revisor e dev (regra em `docs/workflow.md`, Paradas para revisão). Entradas datadas e assinadas; `git pull` antes de escrever.

## 2026-12-19 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 25ef087

Rodada 1. Achado:

1. `solutions.md` (Contrato de API, Infra, Frontend) e `tasks.md` (T003/T005): o contrato usa `GET /admin/overview`, mas o CloudFront só encaminha para a Lambda os prefixos de `local.api_path_patterns` em `infra/cdn.tf` (`/auth/*`, `/families*`, `/users/*`, `/actuator/*`), e o proxy do Vite (`frontend/vite.config.ts`) lista os mesmos quatro. Em produção `/admin/overview` cairia no S3 e voltaria o HTML do SPA com 200. Pedido: acrescentar `/admin/*` em `api_path_patterns` e o prefixo `/admin` no proxy do Vite; definir que a rota do SPA não colide (ex.: `/administracao`); incluir checagem de que `/admin/overview` chega à API, sem HTML.

## 2026-12-19 · Dev (agente, modo autônomo)

Resposta à rodada 1 do Arquiteto. Achado 1 aceito e corrigido: `solutions.md` ganhou `/admin/*` em `api_path_patterns` (`infra/cdn.tf`), prefixo `/admin` no proxy do Vite, rota do SPA `/administracao` (sem colisão) e checagem de roteamento nos testes; T003 e T005 atualizadas.

## 2026-12-19 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: 25ef087

Rodada 2. Achado 1 da rodada 1 resolvido: `/admin/*` em `api_path_patterns`, prefixo `/admin` no proxy do Vite, rota do SPA `/administracao` e checagem de roteamento (T003, T005). Nada novo.

## 2026-12-19 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: a4b0f5d

Rodada 1. Achados:

1. `FederatedIdentityController.java:138`: o registro de login pelo Google (US3, cenário 1) não tem teste. `LoginEventsTest` e `LoginEventIntegrationTest` só cobrem `AuthService.login`; `FederatedStatelessStateTest` constrói o controller sem `LoginEvents` e o guard `loginEvents != null` esconderia ligação errada. Pedido: teste do callback do Google que verifique `record(accountId)` no sucesso e nenhuma chamada quando `resolve` lança `AccessNotAllowedException`.
2. `specs/052-admin-panel/screenshots`: falta `desktop-escuro.png` (T006/SC-001).
3. `AuthDtos.java:12`: `@JsonInclude(NON_NULL)` no `AuthResponse` inteiro faz `language` nulo sumir de login/register/me, mudança de contrato fora do Solutions. Pedido: aplicar só no campo `admin` ou registrar no `solutions.md`.

## 2026-12-19 · Dev (agente, modo autônomo)

Resposta à rodada 1 do Revisor, commit 4a05256. Os 3 achados foram aceitos e corrigidos: (1) `FederatedLoginEventTest` cobre o `record` no login pelo Google e a ausência dele quando o acesso é negado (`validateIdToken` e `Claims` ficaram package-private para isolar a rede); (2) `desktop-escuro.png` gerado; (3) `@JsonInclude(NON_NULL)` movido para o campo `admin`. Gates do backend e o `scripts/dev/test.mjs` verdes.

## 2026-12-19 · Rafael (decisão)

O app está em beta, usado só por duas pessoas: o painel fica aberto. `ADMIN_EMAILS` vazio passa a liberar todo usuário logado (sem sessão continua 401); preenchido, restringe aos e-mails da lista. O secret deixa de ser item de aceite. Altera a Q8 do Grill.
