# Solutions: Feature 030 - Bill Reminders

**Feature Branch**: `spec/030-bill-reminders`

**Base**: [spec.md](spec.md) e [grill.md](grill.md) (Q1 a Q7).

## Objetivo

Backend novo `billreminder` (CRUD simples por família) e, no frontend da 028, a sobreposição das contas na grade e no painel do dia, mais a seção "Bills". Nenhuma chamada ao Google.

## Decisões Técnicas

### Dados (migration `V8__bill_reminder.sql`)

Migration Flyway nova, idempotente (`CREATE TABLE IF NOT EXISTS`), depois da V7 do fix da 028 (`V7__family_calendar_share_failure.sql`). Se outra feature já tiver ocupado a V8 no momento da implementação, usar o próximo número livre.

- `bill_reminder`: `id` (UUID, PK), `family_id` (FK `family`, `ON DELETE CASCADE`), `name` (`VARCHAR(100)`), `due_day` (`SMALLINT`, `CHECK` 1 a 31), `created_at`. Índice em `family_id`.

### Backend

Pacote `com.oraculum.backend.billreminder` (controller, service, repository, DTOs), no padrão dos pacotes existentes. O nome é aparado (`trim`) antes de validar. O limite de 100 por família é garantido na criação, dentro de uma transação que antes trava a linha da família (`SELECT ... FOR UPDATE` em `family`), depois conta e insere; criações concorrentes da mesma família ficam serializadas e nunca passam de 100. Teste de concorrência no backend.

### Ocorrência (frontend)

Em `services/calendarDates.ts`, `billDay(year, month, dueDay)` devolve `min(dueDay, últimoDiaDoMês)`. `FamilyCalendar` monta, para os 42 dias da grade, o mapa dia para contas, com a mesma regra para cada mês que a grade toca, e o junta ao `groupByDay` dos eventos na contagem de marcas e no painel do dia. A lista de contas é lida uma vez ao abrir a tela e mantida em estado; criar, alterar e excluir atualizam o estado local com a resposta. Se a leitura falhar, a seção "Bills" mostra o erro com "Try again" (relê só a lista); a grade e os eventos não são afetados.

### Interface

- Marca da conta na grade distinta do ponto de evento (por exemplo, ponto de outra cor ou forma, conforme `ui-guidelines.md`); `aria-label` do dia cita "bill" (ex.: "..., 1 event, 1 bill").
- Painel do dia: contas e eventos na mesma lista; a conta mostra o rótulo "Bill" no lugar do horário. Botão "+ Bill" ao lado de "+ Event", abrindo formulário inline (nome e dia) como o `CalendarEventForm`.
- Seção "Bills" abaixo do painel do dia: cada conta com "Due day N", "Edit" e "Delete" (com confirmação); vazio: "No bills yet.".
- Componentes novos: `BillReminderForm.tsx`, `BillReminderList.tsx`; serviço `services/billReminders.ts`; tipos em `types/calendar.ts`; estilos em `App.css`.

## Contrato de API

Autenticação por cookie JWT, família do JWT (`/families/me`), formato de erro padrão do backend. No `SecurityConfig` (que termina em `anyRequest().denyAll()`), matchers por método, todos `authenticated()`: `GET` e `POST` em `/families/me/bill-reminders`; `PUT` e `DELETE` em `/families/me/bill-reminders/*`. Qualquer outro método ou subcaminho cai no `denyAll()`. Sem cookie, 403 padrão do app, como as demais rotas fora de `/calendar`.

| Método e rota | Corpo | Sucesso | Erros |
|---|---|---|---|
| `GET /families/me/bill-reminders` | | 200 `[{id, name, dueDay}]` ordenado por `dueDay` e `name` | |
| `POST /families/me/bill-reminders` | `{name (1 a 100), dueDay (1 a 31)}` | 201 `{id, name, dueDay}` | 400 validação; 409 `BILL_LIMIT_REACHED` (já há 100) |
| `PUT /families/me/bill-reminders/{id}` | `{name, dueDay}` | 200 `{id, name, dueDay}` | 400 validação; 404 |
| `DELETE /families/me/bill-reminders/{id}` | | 204 | 404 |

Conta de outra família responde 404, nunca 403.

## Validação

- **Backend** (Postgres de teste como nas outras features): criar, listar ordenado, alterar e excluir; validação de nome vazio, só espaços, 101 caracteres, dia 0 e 32; 409 no 101º; isolamento entre famílias (listagem, PUT e DELETE de outra família dão 404); rota sem cookie rejeitada; métodos não listados (`PATCH`, `PUT` na coleção, `GET` por id) negados; 100 criações concorrentes além do limite não passam de 100; nenhuma chamada ao `GoogleCalendarClient`.
- **Frontend, unitário** (`calendarDates`): `billDay` para dias 28 a 31 em todos os meses, fevereiro bissexto e não bissexto (SC-002).
- **Frontend (Playwright com mocks, 360 px):** US1 a US3 inteiras (incluindo edição com `PUT`, 400 e 404, e falha da leitura da lista com "Try again"), conta no último dia, contas dos meses vizinhos na grade, contas visíveis com erro nos eventos, sem chamada ao backend de contas ao trocar de mês (SC-003), sem rolagem horizontal e alvos de 44 px.
- Sem validação real: não há integração externa.

## Alternativas

- **Evento recorrente (`RRULE`) no Google:** Grill Q1, opção B.
- **Endpoint que devolve as ocorrências do intervalo:** uma chamada por mês sem ganho; a regra é curta e fica no navegador.

## Riscos Técnicos

- **Fuso:** o "hoje" vem do navegador, como na 028; sem impacto em contas de dia inteiro.
- **Regra duplicada no futuro:** se a 031 (Home Dashboard) mostrar contas próximas, deve reusar `billDay` ou pedir à época um endpoint próprio; fora desta feature.
