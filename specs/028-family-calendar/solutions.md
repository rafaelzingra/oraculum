# Solutions: Feature 028 - Family Calendar

**Feature Branch**: `spec/028-family-calendar`

**Base**: [spec.md](spec.md) e [grill.md](grill.md) (Q1 a Q9).

## Objetivo

Backend novo `calendar` (conexão, leitura e criação, falando com a Google Calendar API v3) e a tela `#calendar` no frontend. Os eventos nunca são gravados no app.

## Decisões Técnicas

### Dados (migration `V6__family_calendar.sql`)

Migration Flyway nova em `backend/src/main/resources/db/migration/` (a 022 trocou o `schema.sql` pelas migrations; V1 a V5 já existem), idempotente como as anteriores (`CREATE TABLE IF NOT EXISTS`):

- `family_calendar`: `family_id` (PK, FK `family`), `google_calendar_id`, `connected_by` (FK `app_user`), `refresh_token_enc` (cifra AES-GCM com IV, Grill Q7; anulável: `NULL` significa "reconectar"), `created_at`.
- `family_calendar_share`: `family_id`, `email`, `shared_at`, PK (`family_id`, `email`). Correção pós-aceite (`V7__family_calendar_share_failure.sql`): coluna `failure` (`NULL` = compartilhado; senão o motivo da falha definitiva, `scope` quando falta a permissão de compartilhar), para não repetir a chamada a cada abertura.

### Google (`GoogleCalendarClient`, interface)

Implementação real com `RestTemplate` (como a 005), sem dependência nova: troca do código por tokens (`access_type=offline`, `prompt=consent`, escopos `https://www.googleapis.com/auth/calendar.app.created` e `https://www.googleapis.com/auth/calendar.acls`), renovação do access token, `calendars.insert`, `calendars.get` (reaproveitar o calendário na reconexão), `acl.insert` (`writer`, `sendNotifications=true`), `events.list` (`singleEvents=true`, `orderBy=startTime`, `timeZone=America/Sao_Paulo`) e `events.insert` (`reminders`: popup 30 min). Os testes usam uma implementação simulada.

**Correção pós-aceite (2026-12-14):** o `acl.insert` só aceita os escopos `calendar` ou `calendar.acls` ([referência](https://developers.google.com/workspace/calendar/api/v3/reference/acl/insert)); com só `calendar.app.created` o Google recusava todo compartilhamento (403 `insufficientPermissions`). O consentimento pede também `calendar.acls` ("ver e mudar o compartilhamento dos calendários que você possui"), que continua sem acesso à agenda pessoal. Erros do Google carregam só o status HTTP e o motivo curto (`error.errors[0].reason`), que vão para o log; mensagem e token não.

### Configuração

- `google.calendar.redirect-uri=${GOOGLE_CALENDAR_REDIRECT_URI:http://localhost:8080/families/me/calendar/callback}` em `application.properties`: redirect URI do consentimento do calendário, usado na URL de `connect` e na troca do código no `callback`. É separado do `google.oidc.redirect-uri` (`GOOGLE_OIDC_REDIRECT_URI`) do login da 005, mas usa o mesmo client OIDC (`GOOGLE_OIDC_CLIENT_ID` e `GOOGLE_OIDC_CLIENT_SECRET`). O valor local já está cadastrado no Google Cloud; em produção, o da 023.
- `CALENDAR_TOKEN_KEY` (32 bytes em base64, Grill Q7): chave da cifra AES-GCM do refresh token. Sem ela, ou sem client id, `connect` responde 503 `CALENDAR_NOT_CONFIGURED`.
- `compose.yaml` repassa ao `backend` `GOOGLE_CALENDAR_REDIRECT_URI` e `CALENDAR_TOKEN_KEY`, como já faz com as variáveis do Google; `.env.example` lista `CALENDAR_TOKEN_KEY` só pelo nome.

### Fluxo

- **Conectar:** `GET /families/me/calendar/connect` devolve a URL de consentimento; o `state` é um token próprio de 10 minutos (Grill Q8), emitido por `JwtService` com claim `purpose=calendar-state`, usuário e família, e **sem** o `sub` de sessão. `parseToken` e o `JwtAuthenticationFilter` rejeitam tokens com essa finalidade (não autenticam), e o callback rejeita JWT de sessão (sem `purpose=calendar-state`) como `state`. O callback valida o `state`, **relê o usuário do `state` no banco e só prossegue se ele ainda pertencer à família do `state`** (senão redireciona com `calendarError=1` sem gravar nada; evita que quem saiu, foi removido ou trocou de família em 10 minutos sobrescreva a conexão da família antiga), troca o código, reaproveita o calendário atual da família se o novo token o enxerga (`calendars.get`; reconexão da mesma conta mantém os eventos) ou cria o calendário "Oraculum - <família>" e, **numa única transação**, faz upsert em `family_calendar` (`google_calendar_id`, `connected_by` e token), apaga os `family_calendar_share` da família e compartilha com os e-mails dos usuários da família, **menos o de quem conectou**, que já é o dono (reconexão por outra conta cria novo calendário; o antigo fica no Google, K3). Depois redireciona para `${app.frontend-url}/?calendarConnected=1#calendar` (ou `?calendarError=1#calendar`); o frontend lê e limpa o parâmetro.
- **Compartilhar quem entrou depois:** `GET /families/me/calendar` compara os e-mails da família (menos o de quem conectou) com `family_calendar_share` e compartilha os que não têm tentativa resolvida; falha por e-mail é registrada sem derrubar a resposta e o e-mail volta em `notShared`. Falha temporária (sem resposta, 401, 429, 5xx, limite de uso) é tentada de novo na próxima abertura; falha definitiva (outro 4xx) fica gravada em `failure` e não se repete até uma nova conexão. Escopo insuficiente para na primeira recusa, marca os demais como `scope` sem chamar o Google, e o status responde `sharePermissionMissing: true`.
- **Reconectar:** `invalid_grant` do Google ou token que não decifra (chave trocada) grava `refresh_token_enc = NULL` e mantém a linha, o calendário e os compartilhamentos. Com token `NULL`, `GET /families/me/calendar` responde `reconnectRequired: true` (sem tentar compartilhar) e `events` (GET e POST) respondem 409 `CALENDAR_RECONNECT_REQUIRED`. Uma nova conexão (`connect` e `callback`) faz o upsert e limpa o estado.

## Contrato de API

Autenticação por cookie JWT, família do JWT (`/families/me`), formato de erro padrão do backend.

| Método e rota | Corpo / parâmetros | Sucesso | Erros |
|---|---|---|---|
| `GET /families/me/calendar` | | 200 `{connected, reconnectRequired, calendarName?, connectedByEmail?, notShared: [email], sharePermissionMissing}`; sem conexão, `connected=false` e `reconnectRequired=false`; com token `NULL`, `connected=true` e `reconnectRequired=true` | |
| `GET /families/me/calendar/connect` | | 200 `{url}` | 503 `CALENDAR_NOT_CONFIGURED` (sem client id ou chave) |
| `GET /families/me/calendar/callback` | `code`, `state`, ou `error` | 302 para `${app.frontend-url}/?calendarConnected=1#calendar` ou `?calendarError=1#calendar` | `state` inválido, expirado ou de sessão, `error` do Google, ou usuário que não pertence mais à família do `state`, vira `calendarError=1` e nada é gravado |
| `DELETE /families/me/calendar` | | 204 (apaga vínculo, compartilhamentos e token; idempotente, inclusive no estado reconectar) | |
| `GET /families/me/calendar/events` | `from`, `to` (datas `YYYY-MM-DD`, `to` exclusivo, no máximo 42 dias) | 200 `[{id, title, allDay, start, end}]`; `start` e `end` são `YYYY-MM-DD` se `allDay`, senão ISO-8601 com offset | 400 intervalo inválido; 404 `CALENDAR_NOT_CONNECTED`; 409 `CALENDAR_RECONNECT_REQUIRED`; 502 `CALENDAR_UNAVAILABLE` |
| `POST /families/me/calendar/events` | `{title (1 a 200), date, allDay, startTime?, endTime?, description? (até 2000)}`; horários `HH:mm`, com `allDay=false` ambos obrigatórios e `endTime` depois de `startTime` no mesmo dia | 201 evento como acima | 400 validação; 404, 409 e 502 como acima |

**Segurança (`SecurityConfig` termina em `anyRequest().denyAll()`):** `GET /families/me/calendar/callback` é `permitAll` e identifica a família só pelo `state` (o cookie é SameSite=Strict e não chega do redirect do Google); as demais rotas `/families/me/calendar/**` (GET, POST, DELETE) são `authenticated()`. Sem cookie, essas rotas respondem 401 (um `AuthenticationEntryPoint` só para `/families/me/calendar/**`; as demais rotas do app seguem com o 403 padrão). Em `events`, `end` de evento de dia inteiro é exclusivo, como no Google (um dia: `end` = `start` + 1). Nenhuma resposta contém token, `google_calendar_id` ou o corpo de erro do Google.

### Frontend

- Seção `#calendar` (o frontend não tem roteador: hash como `#family` e `#pantry` em `App.tsx` e `Layouts.tsx`; o item do menu deixa de ser desabilitado), páginas e componentes `CalendarPage.tsx`, `FamilyCalendar.tsx`, `CalendarEventForm.tsx`, utilitário `calendarDates.ts`, serviço `services/calendar.ts` e estilos em `App.css`.
- Estados: sem conexão (convite), carregando, vazio, erro com "Try again", reconectar. Grade do mês de domingo a sábado com o dia de hoje e marcas nos dias com evento; "Today", anterior e próximo; painel do dia; formulário "+ Event" inline ou em painel (não existe `Dialog` no app). Eventos de vários dias aparecem em cada dia ocupado. A tela de conexão lista `notShared` e tem "Disconnect"; com `sharePermissionMissing`, mostra o aviso e "Reconnect". Ao voltar para a aba (`visibilitychange`), relê o mês exibido sem esvaziar a tela e descarta os outros meses guardados, para mostrar eventos criados ou movidos direto no Google.
- O 503 `CALENDAR_NOT_CONFIGURED` em `connect` aparece no convite como "Google Calendar is not set up yet. Ask the app admin."
- Cada mês carregado chama `events` com `from` no primeiro dia da grade e `to` seis semanas depois.

## Validação

- **Backend** (`calendar` com `GoogleCalendarClient` simulado, Postgres de teste como nas outras features): conectar cria calendário e compartilha com todos os e-mails; reconexão (novo calendário, `connected_by` e token, compartilhamentos antigos apagados e refeitos); rotas `/families/me/calendar/**` sem cookie dão 401, exceto `callback`, que sem `state` válido não grava nada; `state` adulterado ou expirado; JWT de sessão como `state` rejeitado no callback; usuário que saiu da família antes do callback não altera a conexão (nada gravado, `calendarError=1`); callback com `error` do Google redireciona com `calendarError=1` sem gravar; `connect` sem client id ou chave dá 503 `CALENDAR_NOT_CONFIGURED`; token `calendar-state` rejeitado como sessão (`parseToken` e filtro); compartilhamento tardio de novo usuário e `notShared` quando falha; leitura com intervalo inválido; `GET .../events` faz exatamente uma `events.list` no Google simulado e não grava evento no banco (SC-003); criação com validações; `invalid_grant` e token indecifrável gravam `refresh_token_enc` nulo, `GET /families/me/calendar` devolve `reconnectRequired: true`, `events` dá 409 e nova conexão limpa o estado; isolamento entre famílias; o token fica cifrado no banco e nunca aparece em resposta ou log.
- **Frontend (Playwright com mocks, 360 px):** US1 a US3 inteiras, incluindo erro, reconectar, evento de dia inteiro, evento de vários dias, uma única requisição `events` por mês exibido (SC-003), sem rolagem horizontal e alvos de 44 px.
- **Validação real (T010, aceite do Rafael depois do merge):** no ambiente local já configurado, conectar, criar evento no app e conferir no Google de dois usuários; medir a abertura do mês (SC-003). Manual; não roda no CI e não bloqueia o PR. Em produção, depois da 023.

## Alternativas

- **Biblioteca oficial `google-api-services-calendar`:** dependência grande para cinco chamadas; descartada (a 005 já usa `RestTemplate`).
- **Evento com convidados em vez de calendário compartilhado:** Grill Q1, opção B.
- **Cache dos eventos no banco:** contra a decisão do Product Vision.

## Riscos Técnicos

- **Cota e latência do Google:** uma chamada por mês exibido, sem cache; aceitável para o uso familiar.
- **Chave de cifra perdida ou trocada:** tokens ilegíveis viram `reconnectRequired`.
- **App em modo de teste no Google:** Grill K1.
