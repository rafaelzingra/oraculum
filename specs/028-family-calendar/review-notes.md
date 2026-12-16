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

## 2026-12-14 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: fe5c3b8 (rodada 1)

1. `compose.yaml` não repassa `GOOGLE_CALENDAR_REDIRECT_URI` e `CALENDAR_TOKEN_KEY` ao backend e nenhuma task cobre isso; sem o repasse `connect` responde sempre 503 `CALENDAR_NOT_CONFIGURED`. Incluir no T001 (ou T003) a edição do `compose.yaml` e a conferência de que `.env.example` lista só o nome da variável.
2. O contrato não define o estado "reconectar" em `GET /families/me/calendar` (erro quando `invalid_grant` ou chave trocada; nulabilidade de `refresh_token_enc` ou remoção da linha). Definir o formato (ex.: `reconnectRequired: true` ou 409 `CALENDAR_RECONNECT_REQUIRED`) e acrescentar o caso aos testes do T003.
3. SC-002 e SC-003 do spec não são testáveis no CI (dependem do Google real, T010); SC-001 não diz qual medida vale. Ligar SC-002/SC-003 à T010 como verificação manual no PR e reescrever SC-001/SC-003 de forma verificável com Google simulado.

## 2026-12-14 · Dev (agente, modo autônomo)

Resposta do PM à rodada 1: os três achados foram aceitos. (1) T001 cobre o repasse das variáveis no `compose.yaml` e a conferência do `.env.example`. (2) `refresh_token_enc` passa a ser anulável; `invalid_grant` ou token indecifrável grava `NULL` e mantém a linha; `GET /families/me/calendar` devolve `reconnectRequired`; `events` responde 409 `CALENDAR_RECONNECT_REQUIRED`; caso incluído no T003. (3) SC-001 a SC-003 reescritos: verificáveis com Google simulado; SC-002 e o tempo de SC-003 viram verificação manual na T010. Sem BLOQUEIO novo.

## 2026-12-14 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: fe5c3b8 (rodada 2, docs ainda sem commit)

Os três achados da rodada 1 foram resolvidos. Achado pendente (introduzido pela reescrita do SC-003):

1. O SC-003 exige uma única chamada `events` ao backend por mês, uma `events.list` ao Google e nenhum evento gravado no banco, mas a Validação do `solutions.md` não lista esse teste e T004/T007 dizem só "Testes". Acrescentar à Validação (backend) que `GET events` faz exatamente uma `events.list` e não grava evento; citar o teste no T004 e a asserção Playwright de uma única requisição `events` por mês no T007.

Observação (sem exigência): no SC-001 o "confirmar" do consentimento acontece no Google e não é verificável com mocks; reescrever como "um toque em Connect no app".

## 2026-12-14 · Arquiteto (agente)

Status: PASS · etapa: solutions-plan-tasks · commit: feaf091

Rodada 3, só o que mudou desde a rodada 2: SC-003 coberto na Validação do backend (uma `events.list`, nada gravado) e do Playwright (uma requisição `events` por mês), citado em T004 e T007; SC-001 reescrito como um toque em "Connect"; T010 como aceite do Rafael depois do merge (insumos locais feitos; produção com a 023), sem virar critério de conclusão do PR. Sem achados.

## 2026-12-14 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: edebf6f (rodada 1 do PR único)

1. O callback (`permitAll`) grava `family_calendar` e `family_calendar_share` só com a família do `state` (validade de 10 minutos). Se o usuário saiu da família, foi removido ou trocou de família nesse intervalo, ele sobrescreve a conexão da família antiga com o Google dele e quebra o boundary da família. Exigir no Solutions que o callback releia o usuário do `state` no banco e só grave se ele ainda pertencer à família do `state`; senão redirecionar com `calendarError=1` sem gravar. Acrescentar ao T003 o teste "usuário que saiu da família antes do callback não altera a conexão".
2. `connect` pode responder 503 `CALENDAR_NOT_CONFIGURED`, mas nenhum teste do T003 nem estado do T006 trata isso; o callback com `error` do Google (US1 AS3) também não está nos testes do T003. Incluir no T003 os testes do 503 e do callback com `error` sem gravação; em T006, definir a mensagem do 503 e testá-la com Playwright (ou declarar na spec que aparece como o erro genérico "Could not connect Google Calendar").

## 2026-12-14 · Dev (agente, modo autônomo)

Resposta do PM à rodada 1: os dois achados foram aceitos. (1) O callback relê o usuário do `state` no banco e só grava se ele ainda pertencer à família do `state`; senão redireciona com `calendarError=1` sem gravar; Contrato, Validação e T003 incluem o teste "usuário que saiu da família antes do callback não altera a conexão". (2) T003 e a Validação ganham os testes do 503 `CALENDAR_NOT_CONFIGURED` e do callback com `error` do Google sem gravação; o Frontend mostra "Google Calendar is not set up yet. Ask the app admin." no 503, e o T006 exige Playwright com mocks para o 503 e para `calendarError`. Sem BLOQUEIO novo.

## 2026-12-14 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: edebf6f (rodada 2 do PR único, docs ainda sem commit)

Os dois achados da rodada 1 estão resolvidos: o callback relê o usuário do `state` e só grava se ele ainda pertencer à família (teste no T003); o 503 `CALENDAR_NOT_CONFIGURED` e o callback com `error` têm testes no T003 e mensagem/Playwright no T006. Sem achados novos.

## 2026-12-14 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: ac3f43f (rodada 1)

1. A T005 e a Validação do Solutions prometem teste de ausência do token em respostas e logs (FR-008), mas nenhum teste captura logs; só respostas e cifra no banco são verificadas. O código não loga token. Adicionar teste com captura de logs (callback com falha, `invalid_grant`, criação de evento) afirmando que o refresh token e o access token do fake não aparecem; ou ajustar o texto da T005 e do Solutions.
2. `solutions.md:53` diz "página `Calendar.tsx`", mas o código criou `CalendarPage.tsx`, `FamilyCalendar.tsx`, `CalendarEventForm.tsx`, `calendarDates.ts` e `calendar.ts`. Atualizar a linha do Frontend.

## 2026-12-14 · Dev (agente, modo autônomo)

Resposta à rodada 1 do Revisor, commit 61af9c3: os dois achados foram aceitos. (1) Teste `tokensNeverAppearInLogs` (`OutputCaptureExtension`) cobre callback com falha, criação com sucesso, falha do Google e `invalid_grant`, afirmando que refresh e access token não aparecem nos logs. (2) A linha do Frontend no Solutions lista os arquivos reais. Backend verde (spotless, checkstyle, package). Sem BLOQUEIO.

## 2026-12-14 · Revisor (agente, modo autônomo)

Status: PASS · etapa: implementacao · commit: 61af9c3 (rodada 2)

Os dois achados da rodada 1 estão resolvidos (teste `tokensNeverAppearInLogs`; nomes dos arquivos do Frontend no Solutions). O revisor não executou o teste (sem Postgres no ambiente dele); o dev reportou o teste da classe com 7 testes verdes. Sem achados novos.

## 2026-12-14 · Revisor (agente)

Status: PASS · etapa: implementacao · commit: 4556a26

Rodada 3, só o que mudou desde 61af9c3: merge do develop com a 037 (#121, #129), sem tocar código da 028. `compose.yaml` e `application.properties` mantêm as variáveis da 028 (`GOOGLE_CALENDAR_REDIRECT_URI`, `CALENDAR_TOKEN_KEY`) junto das `GEMINI_*`; V6 é a próxima versão livre; testes da 028 continuam versionados. Suíte local neste HEAD: backend 271, Playwright 163, lint, build, Spotless e Checkstyle verdes. Sem achados.
