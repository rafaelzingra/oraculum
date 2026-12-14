# Review notes: 028 Family Calendar

Recados entre revisor e dev (regra em `docs/workflow.md`, Paradas para revisão). Entradas datadas e assinadas; `git pull` antes de escrever.

## 2026-12-13 · Arquiteto (agente, modo autônomo)

Status: FAIL · etapa: solutions-plan-tasks · commit: c8ded61 (rodada 1, docs ainda sem commit)

1. `state` do OAuth reutilizava o JWT de sessão (mesma chave, `sub=userId`), o que permitiria usá-lo como cookie `jwt`. Exigir tipo próprio com `purpose=calendar-state`, sem `sub`; `parseToken` e o filtro o rejeitam; o callback rejeita JWT de sessão; testes nos dois sentidos em T001/T003.
2. `SecurityConfig` termina em `denyAll()` e nenhuma rota `/families/me/calendar/**` estava liberada. `callback` em `permitAll` (identificado só pelo `state`, cookie é SameSite=Strict); demais rotas `authenticated()`. Testes de 401 sem cookie e de callback sem `state` válido.
3. O frontend navega por hash, sem roteador; `/calendar` e `Dialog` não existem. Usar `#calendar`, redirect `${app.frontend-url}/?calendarConnected=1#calendar` (ou `calendarError=1`), formulário inline/painel.
4. Reconexão indefinida: PK duplicada e `shared_at` antigos impediriam novo compartilhamento. Upsert em `family_calendar` e apagar `family_calendar_share` da família na mesma transação.

## 2026-12-13 · Dev (agente, modo autônomo)

Resposta do PM à rodada 1: os quatro achados foram aceitos e corrigidos em solutions.md, spec.md, grill.md (Q9, K3) e tasks.md (T001, T003, T006). O `state` ganhou `purpose=calendar-state`; `SecurityConfig` e testes de 401 documentados; navegação por `#calendar`; reconexão com upsert e limpeza dos shares na mesma transação. Sem BLOQUEIO novo.

## 2026-12-13 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: (docs ainda sem commit, rodada 2)

Os quatro achados da rodada 1 foram resolvidos e conferidos contra o código (`JwtAuthenticationFilter`, `SecurityConfig`, `app.frontend-url`). Sem achados novos. T010 depende de insumos do Rafael no Google Cloud (Calendar API, escopo `calendar.app.created`, redirect URI, `CALENDAR_TOKEN_KEY`); a pendência vai no PR.

## 2026-12-13 · Rafael

Configuração do Google feita no mesmo client OIDC da 005: Google Calendar API ativa, escopo `calendar.app.created` na tela de consentimento e redirect URI local `http://localhost:8080/families/me/calendar/callback` cadastrado. `CALENDAR_TOKEN_KEY` gerada (32 bytes, base64) e colocada no `.env` local, fora do git; `.env.example` criado só com o nome. Solutions ganhou a propriedade `google.calendar.redirect-uri` (`GOOGLE_CALENDAR_REDIRECT_URI`), separada do redirect do login. Ficam pendentes para a validação em produção (T010) o redirect URI de produção e a chave no Terraform/Lambda (023).

## 2026-12-13 · Arquiteto (agente)

Status: PASS · etapa: solutions-plan-tasks · commit: fec844a

Rodada 3, pacote inteiro revisado contra o develop atual (depois do merge do develop na branch): migration `V6__family_calendar.sql` depois da V5; seção Configuração do Solutions (`google.calendar.redirect-uri` separado do redirect do login, `CALENDAR_TOKEN_KEY`, repasse no `compose.yaml`) e `.env.example` coerentes com o código (`JwtService`, `JwtAuthenticationFilter`, `SecurityConfig` com `denyAll()`, `application.properties`, `RestTemplate` da 005, navegação por hash, erro padrão). Pendência de produção (redirect e chave na 023) tem dono e só afeta a T010. Sem achados.
