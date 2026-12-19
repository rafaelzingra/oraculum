# Solutions: Feature 057 - Calendar Day Window

**Feature Branch**: `spec/057-calendar-day-window`

**Inputs**: [spec.md](spec.md), [grill.md](grill.md)

## Decisão

Dois endpoints novos no módulo `calendar` (editar e marcar como feito), descrição e "feito" na leitura de eventos, e no frontend uma janela (`CalendarDayDialog`) que substitui o card do dia e o formulário solto. Sem migration, tabela ou dependência nova.

## Contrato de API

Rotas em `/families/me/calendar`, autenticadas, sempre no calendário da família do JWT (o cliente nunca envia `calendarId`). `eventId` validado como na 043 (400 `INVALID_REQUEST` antes de chamar o Google). Erros no formato `{error, code}` das demais rotas, sem corpo de erro do Google.

- `EventResponse` ganha `description` (texto ou `""`, nunca nulo) e `done` (boolean, `false` se o evento não tem a propriedade), em `GET /events`, `POST /events` e nas novas rotas.
- `PUT /events/{eventId}`: edição completa; corpo igual ao do `POST /events` (`title`, `date`, `allDay`, `startTime`, `endTime`, `description`), mesma validação (`validate(request)`). `200` com o `EventResponse` atualizado. Erros: 400 `INVALID_REQUEST`; 401; 404 `CALENDAR_NOT_CONNECTED`; 404 `EVENT_NOT_FOUND` (Google 404 ou 410, mensagem `calendar.event_not_found`); 409 `CALENDAR_RECONNECT_REQUIRED`; 502 `CALENDAR_UNAVAILABLE`.
- `PATCH /events/{eventId}/done`: corpo `{ "done": true | false }` (ausente, nulo ou JSON malformado: 400 `INVALID_REQUEST`). `200` com o `EventResponse`. Mesmos erros do `PUT`.
- `DELETE /events/{eventId}`: inalterado (043).

## Backend (módulo `calendar`)

- `GoogleCalendarClient.CalendarEvent` ganha `description` e `done`; `listEvents` e `toEvent` leem `description` e `extendedProperties.shared.done` (`"true"` é feito; ausente ou outro valor, não).
- `GoogleCalendarClient.patchEvent(accessToken, calendarId, eventId, NewEvent)`: `events.patch` com `sendUpdates=none`, enviando `summary`, `description` (`""` apaga), `start` e `end`. Ao trocar entre dia inteiro e horário, o lado antigo vai como `null` (`start: {date: null, dateTime, timeZone}` e o inverso). Não envia `reminders` nem `extendedProperties`, que ficam como estão (o "feito" sobrevive à edição).
- `GoogleCalendarClient.setDone(accessToken, calendarId, eventId, boolean)`: `events.patch` com `extendedProperties.shared.done = "true"`, ou `null` para remover a chave ao desmarcar. Sem outros campos.
- Ambos: 404 e 410 do Google viram `EventNotFoundException`, interna ao módulo; as demais falhas lançam `GoogleCalendarException` (`CalendarException.unavailable()` no serviço, como em `createEvent`). Só status e motivo vão ao log.
- `CalendarService.updateEvent` e `CalendarService.setDone`: `access(userId)`, depois o cliente; `CalendarController` mapeia as rotas e a validação do corpo reaproveita a de `createEvent`.
- `GoogleCalendarRestClient` passa a usar `JdkClientHttpRequestFactory` no `RestTemplate`: o cliente padrão do JDK/Spring não suporta `PATCH`. A troca vale para todas as chamadas ao Google (token, calendário, ACL, eventos). Um construtor package-private recebe a base da API só para teste.
- `FakeGoogleCalendarClient` ganha `patchEvent` e `setDone` (registra chamadas, simula 404/410 e falhas).

## Frontend

- `types/calendar.ts`: `CalendarEvent` ganha `description` e `done`. `services/calendar.ts`: `updateCalendarEvent(id, event)` e `setCalendarEventDone(id, done)`, resultado `{ok, event}` ou `{ok:false, message, reconnectRequired?, notFound?}`, no padrão de `deleteCalendarEvent`.
- Novo `CalendarDayDialog` (`role="dialog"`, `aria-modal`, `aria-labelledby` no dia): foco preso com `Tab` e `Shift+Tab`, foco inicial no título, foco devolvido ao botão do dia ao fechar, `Esc`, toque no fundo, X, e voltar do celular (`history.pushState` ao abrir e `popstate` ao fechar, sem mudar a URL). Rolagem do corpo da página travada enquanto aberta. Em celular, folha ancorada embaixo (até 90% da altura, tela cheia com o formulário); acima de 768 px, centralizada, largura máxima 480 px. Estilos em `App.css`, alvos de 44 px, quebra de linha a 360 px.
- Lista do dia (dentro da janela), letra menor: aniversários, feriados e contas sem caixinha; compromissos em `CalendarEventItem` reescrito: caixinha (otimista, desfaz e mensagem na linha se falhar, Grill Q7), horário ou "dia inteiro", nome (riscado se feito); tocar ou clicar expande descrição (texto simples, `white-space: pre-wrap`) e ações lápis e lixeira; para `pointerType === 'touch'`, arrasto horizontal de pelo menos 56 px revela as mesmas ações (Grill Q9). A lixeira reaproveita a confirmação inline e `deleteCalendarEvent` da 043. Lápis oculto em evento de vários dias, com a nota "ajustar no Google" (Grill Q6). O lápis fica oculto quando `eventDays(event).length > 1` (função que já existe; inclui evento com horário que atravessa a meia-noite) ou quando o horário final não é posterior ao inicial no mesmo dia (fim às 00:00, ex.: 22:00 a 00:00: `eventDays` trata 00:00 como exclusivo e o `validate` do `PUT` daria 400).
- Formulário: `CalendarEventForm` passa a aceitar `event` opcional (edição, preenchido, chama `updateCalendarEvent`) além de `initialDate` (criação), com a mesma validação e o limite de 2000 caracteres da descrição: acima disso mostra `event.description_long`, não salva e não corta (Grill Q11); o `PUT` também devolve 400 `INVALID_REQUEST`; renderizado dentro da janela, que aumenta. `BillReminderForm` abre do mesmo jeito, com o dia. Ao salvar, a janela volta à lista do dia. `saved` em `FamilyCalendar` passa a substituir por `id` (editar) ou acrescentar (criar), recalculando os meses carregados pelos dias do evento, sem `listCalendarEvents`; 404 `EVENT_NOT_FOUND` chama `eventGone`.
- `FamilyCalendar`: tocar no dia abre a janela (o `selected` continua marcando o dia); saem o card do dia (`calendar-day-panel`) e o formulário solto. `AgendaItem` dos próximos vira linha simples dentro do card do mês. `buildUpcoming` (`agenda.ts`) e as fontes de `notifications.ts` (evento) ignoram `done`.
- `BillReminderList` recolhido por padrão, no padrão do histórico de compras (045). Em `CalendarPage`, o card "Conexão" vira nota de rodapé (`calendar.footer`: "Calendário Oraculum · conectado por <nome>") com "Desconectar" como link e a confirmação atual; alertas de conexão só quando existem, com o botão de reconectar.
- Textos pt e en: `calendar.mark_done`, `calendar.edit`, `calendar.event_not_found`, `calendar.done_failed`, `calendar.update_failed`, `calendar.multi_day_note`, `calendar.footer`, `calendar.close`, `calendar.bills_toggle` e o necessário da janela, nos dois dicionários.

## Validação

- **Backend (integração, fake do Google):** leitura com `description` e `done` (com e sem a propriedade); `PUT` com sucesso (corpo enviado ao Google, troca de dia inteiro para horário e inverso, `description` vazia), 400 de corpo (inclusive descrição com 2001 caracteres, sem chamar o Google) e de `eventId`, 404 de evento sumido (404 e 410 do fake), 404 sem conexão, 409 reconectar, 502 recusa, 401, outra família nunca alcança o calendário alheio; `PATCH done` true, false (chave removida), corpo inválido e os mesmos erros. Teste do `GoogleCalendarRestClient`: URL, método, `sendUpdates=none`, `null` nos campos trocados e em `done`.
- **Frontend (unidade):** `buildUpcoming` e notificações ignoram feito; o mapeamento de `done` e `description`; a regra de vários dias (dia inteiro de 1 e de 2 dias, horário no mesmo dia, horário de 23:00 a 01:00 do dia seguinte, horário de 22:00 a 00:00).
- **Frontend (Playwright com mocks, 360 px, claro e escuro, pt e en):** abrir o dia, linhas e tipos, dia vazio, marcar e desmarcar (inclusive falha e desfazer), descrição e ações ao tocar, deslizar só com toque, editar (mesmo dia, outro dia, recusa, evento sumido, descrição de 2001 caracteres com erro e sem salvar, evento com horário atravessando a meia-noite sem lápis e com a nota), descrição com tags HTML (ex.: `<b>oi</b><script>`) exibida como texto literal, sem elemento criado, apagar com confirmação, adicionar evento e conta, fechar por X, Esc, fora e voltar, foco preso e devolvido, página sem card do dia e do formulário, próximos em linhas, contas recolhidas, nota de rodapé e alertas só quando existem, sem rolagem horizontal. Ajuste dos specs que mockam eventos (agora com `description` e `done`) e dos que usavam o card do dia.
- **Aceite real (SC-004):** com o Google real, marcar, editar e conferir no Google e noutra conta; é do Rafael.

## Alternativas

- **Tabela própria de "feito"** (descartada: Product Vision manda guardar no evento).
- **`PATCH` para editar:** o corpo é completo, então `PUT`; descartado o patch parcial para não ter semântica de campo ausente.
- **Biblioteca de modal ou de gestos:** descartada; foco preso e arrasto cabem em poucas linhas e evitam dependência.

## Riscos Técnicos

- Escopo `calendar.app.created` e `events.patch` em eventos de outra origem (Grill K1).
- `JdkClientHttpRequestFactory` (necessário para `PATCH`) afeta todas as chamadas ao Google, não só as novas; mitigado por teste do construtor de produção contra servidor HTTP local (método, caminho, `sendUpdates=none`, cabeçalho e corpo) e pela suíte existente do cliente. Confirmar com o Google real no aceite (SC-004).
- Troca de dia inteiro e horário exige `null` explícito no lado antigo; coberto pelo teste do cliente REST.
