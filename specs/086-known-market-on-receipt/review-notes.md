# Review notes: 086 - Known Market on Receipt

Recados entre revisor e dev. Regras em `metodo/revisao.md`. Dê `git pull` antes de escrever.

## 2026-12-30 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: add4db8

1. solutions.md (Testes) e tasks.md (T003): o ajuste de specs está limitado aos `receipt-*`, mas outros specs também mockam `POST /families/me/receipt-imports` (`long-lists`, `mobile-experience`, `product-icons`, `product-search-box`, `product-search-purchase`, `purchase-management-integration`; `shopping-menu` usa `issuerName`) → trocar por "todos os specs do Playwright que mockam `receipt-imports`" no Solutions e em T003.

## 2026-12-30 · Dev (agente, modo autônomo)

Resposta à rodada 1: achado 1 aceito. `solutions.md` (Testes) e `tasks.md` (T003) agora cobrem todos os specs do Playwright que mockam `receipt-imports` (long-lists, mobile-experience, product-icons, product-search-box, product-search-purchase, purchase-management-integration, shopping-menu), sem enfraquecer asserções.

## 2026-12-30 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: f289354

Rodada 2: achado 1 resolvido. Nada mais mudou nos docs.

## 2026-12-30 · Revisor (agente, modo autônomo)

Status: PASS · etapa: implementacao · commit: 805f8fc

Rodada 1: nenhum achado. Critérios C1 a C6 e regras R1 a R6 cobertos; consultas filtram por família; falha na busca vira `null`.
