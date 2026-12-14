# Solutions: Feature 043 - Calendar Event Deletion

**Feature Branch**: `spec/043-calendar-event-deletion`

**Base**: [spec.md](spec.md) e [grill.md](grill.md) (Q1 a Q5). Reaproveita o módulo `calendar` da 028.

## Objetivo

Um endpoint que apaga um evento do calendário da família no Google (`events.delete`) e a ação "Delete" com confirmação no painel do dia. Sem migration, tabela ou dependência nova.

## Contrato de API

| Rota | Entrada | Sucesso | Erros |
|---|---|---|---|
| `DELETE /families/me/calendar/events/{eventId}` | `eventId` no caminho: 1 a 1024 caracteres entre letras, dígitos, `_` e `-` (ids do Google, inclusive de instância como `abc_20261214T130000Z`) | 204 sem corpo (inclusive quando o evento já não existe no Google) | 400 `INVALID_REQUEST` `eventId` inválido; 401; 404 `CALENDAR_NOT_CONNECTED`; 409 `CALENDAR_RECONNECT_REQUIRED` (e `FAMILY_NOT_FOUND`); 502 `CALENDAR_UNAVAILABLE` |

Mesmo formato de erro `{message, code}` das demais rotas do calendário, sem corpo de erro do Google. O calendário é sempre o da família do JWT (`access(userId)`); o app nunca recebe `calendarId` do cliente. Só `DELETE` de evento: nada muda em `GET`/`POST events`.

## Decisões Técnicas

### Backend (módulo `calendar`)

- `GoogleCalendarClient.deleteEvent(accessToken, calendarId, eventId)`: `DELETE /calendars/{id}/events/{eventId}` (Google `events.delete`) com `sendUpdates=none` (não notifica convidados). 404 e 410 viram sucesso silencioso; as demais falhas lançam `GoogleCalendarException` (como `calendarExists` já trata status). `GoogleCalendarRestClient` usa o `call` existente com `eventId` codificado na URL.
- `CalendarService.deleteEvent(userId, eventId)`: `access(userId)`, depois `google.deleteEvent`; `GoogleCalendarException` vira `CalendarException.unavailable()`, como em `createEvent`.
- `CalendarController`: `@DeleteMapping("/events/{eventId}")` valida o `eventId` com o padrão acima (400 se falhar, antes de qualquer chamada ao Google) e responde 204.
- `FakeGoogleCalendarClient` ganha `deleteEvent` (registra chamadas, simula 404/410 e falhas) para os testes.
- Não há registro de quem apagou nem do evento (Grill D2); log só com status e motivo, como o resto do módulo.

### Frontend

- `services/calendar.ts`: `deleteCalendarEvent(id)` com `DELETE /families/me/calendar/events/{id}` (id codificado); resultado `{ok}` ou `{ok:false, message, reconnectRequired?}`: 204 sucesso; 401/403 mensagem de entrar de novo (como as outras funções); 409 reconectar; demais "Could not delete the event. Try again.".
- `FamilyCalendar.tsx` e novo `CalendarEventItem` (ou trecho no mesmo arquivo) no `<li>` de evento: "Delete" abre a confirmação inline no padrão de `BillReminderList` (Q4), com botão desabilitado durante a chamada. Sucesso: remove o `id` de todas as listas de `byMonth` (Q5), sem `listCalendarEvents`. 409 chama `onReconnect`. Falha: mensagem no item, evento mantido.
- Estilos em `App.css`, alvos de 44 px e quebra de linha a 360 px.

## Validação

- **Backend (integração, com o fake do Google):** 204 e a chamada ao calendário da família; 204 quando o fake responde 404 e 410; 502 quando recusa; 404 sem conexão; 409 com token `NULL`/`invalid_grant`; 400 com `eventId` inválido sem chamar o Google; 401 sem JWT; outra família nunca alcança o calendário alheio (SC-003). Teste do `GoogleCalendarRestClient` (URL, método, `sendUpdates=none`, 404/410 como sucesso).
- **Frontend (Playwright com mocks, 360 px):** US1 e US2 inteiras: "Delete", cancelar, confirmar e sumir da lista e do contador da grade sem nova leitura de eventos (SC-001); evento de vários dias some de todos os dias; recusa mantém o evento e mostra a mensagem; 409 leva a reconectar; sem rolagem horizontal e alvos de 44 px (SC-004).
- **Validação real (SC-005):** com o Google real, criar um evento pelo app, apagar e conferir no Google; apagar também um evento criado direto no Google. É o aceite do Rafael.
- **Regressão:** testes da 028 e 030 seguem verdes.

## Alternativas

- **Restringir ao autor:** exigiria gravar autor em propriedade do evento e não cobre eventos do Google; descartado (Grill Q1).
- **Apagar a série (`recurringEventId`):** campo novo no contrato e risco de apagar mais que o exibido; descartado (Grill Q2).
- **Modal de confirmação:** padrão novo; descartado (Grill Q4).

## Riscos Técnicos

- O escopo `calendar.app.created` cobre eventos do calendário criado pelo app; se o Google recusar a exclusão por escopo ou permissão, a falha aparece como 502 e a mensagem genérica. Isso é verificado no aceite real (SC-005).
- Grill K1 e K2.
