# Solutions: Feature 029 - Birthdays & Holidays

**Feature Branch**: `spec/029-birthdays-holidays`

**Base**: [spec.md](spec.md) e [grill.md](grill.md) (Q1 a Q7).

## Objetivo

Campo `birthDate` no membro e um endpoint de leitura `special-dates` no módulo `calendar` que devolve aniversários e feriados do período, mostrados na tela `#calendar` da 028. Nada é gravado além da data do membro.

## Decisões Técnicas

### Dados (migration `V10__member_birth_date.sql`)

Migration Flyway idempotente: `ALTER TABLE family_member ADD COLUMN IF NOT EXISTS birth_date DATE` (anulável). Na develop, V7 é o fix da 028, V8 a 030 e V9 a 040; usar o próximo número livre se `V10` já existir na implementação. `FamilyMember`, `FamilyMemberRepository` e `FamilyMemberResponse` ganham `birthDate`.

### Backend

- **Edição:** `PATCH /families/me/members/{memberId}/birth-date`, ao lado de `.../name`, com a mesma autorização do `FamilyMemberController`. A rota já é coberta por `/families/me/members/**` no `SecurityConfig`. O corpo chega como `{birthDate: String}` (não `LocalDate`), parseado e validado no serviço/controller; qualquer falha emite `ErrorResponse(error, "INVALID_BIRTH_DATE")` (o construtor de um argumento fixaria `MUTATION_REJECTED`, e o controller não trata corpo malformado). `null` explícito limpa a data.
- **Relógio:** "hoje" (para "data futura" e o `max` do campo) é a data em America/Sao_Paulo, como `GoogleCalendarRestClient.ZONE` da 028, obtida de um `Clock` injetável no serviço para os testes fixarem o dia.
- **Feriados:** classe pura `BrazilianHolidays` (sem estado, sem dependência) com os feriados do Grill Q4; Páscoa pelo algoritmo gregoriano anônimo (Meeus/Jones/Butcher) e Sexta-feira Santa = Páscoa menos 2 dias. O 20 de novembro só a partir de 2024. Títulos (`title` do `special-dates`, texto exato dos testes):

  | Data | Título |
  |---|---|
  | 1 jan | New Year's Day |
  | Páscoa − 2 dias | Good Friday |
  | 21 abr | Tiradentes' Day |
  | 1 mai | Labour Day |
  | 7 set | Independence Day |
  | 12 out | Our Lady of Aparecida |
  | 2 nov | All Souls' Day |
  | 15 nov | Republic Day |
  | 20 nov (a partir de 2024) | Black Consciousness Day |
  | 25 dez | Christmas Day |
- **Aniversários:** para cada membro com `birth_date`, a data no ano de cada dia do intervalo; 29/02 vira 28/02 em ano não bissexto (Q6); só a partir do ano seguinte ao do nascimento. `turns` = ano da data menos ano de nascimento.
- **Serviço:** `SpecialDatesService` no pacote `calendar`, lê só `family_member` da família do JWT. Não usa `GoogleCalendarClient` nem exige conexão; o frontend só o chama com o calendário conectado (Q3).

## Contrato de API

Autenticação por cookie JWT, família do JWT, formato de erro padrão de cada módulo. Segurança: `/families/me/calendar/**` já é `authenticated()` com 401 sem cookie (028).

| Método e rota | Corpo / parâmetros | Sucesso | Erros |
|---|---|---|---|
| `PATCH /families/me/members/{memberId}/birth-date` | `{birthDate}`: `YYYY-MM-DD` ou `null` (limpa) | 200 `FamilyMemberResponse` com `birthDate` | 400 `INVALID_BIRTH_DATE` (futura em America/Sao_Paulo, anterior a 1900, formato inválido ou texto não data); 400 `MUTATION_REJECTED` "Membro não encontrado na família atual." para membro de outra família ou inexistente, como o `PATCH .../name` |
| `GET /families/me/members` | | 200 lista agora com `birthDate` (`YYYY-MM-DD` ou `null`) | |
| `GET /families/me/calendar/special-dates` | `from`, `to` (`YYYY-MM-DD`, `to` exclusivo, no máximo 42 dias, como `events`) | 200 `[{date, kind, title}]`, `kind` = `BIRTHDAY` ou `HOLIDAY`, `title` como "Ana's birthday (turns 8)" ou "Christmas Day", ordenado por data, aniversários antes de feriados | 400 intervalo inválido |

Nenhuma resposta traz o `id` ou a data de nascimento de outros dados além do que o endpoint de membros já expõe.

### Frontend

- `types/member.ts` e `services/member.ts`: `birthDate` e a chamada do `PATCH`. Campo "Birth date" (`input type=date`, com `max` hoje) na edição do membro em `FamilyPage`/`FamilyAccess`, com "Clear".
- `services/calendar.ts` e `FamilyCalendar.tsx`: uma chamada `special-dates` por mês exibido, em paralelo com `events`, com os mesmos `from` e `to`; falha de uma não bloqueia a outra (US2.5). Marcas de cor por tipo na grade e itens "All day" no painel do dia, estilos em `App.css`.
- **Convivência com as contas da 030** (mesma tela): o estado `special-dates` é separado do das contas e do de `events`; carregamento ou falha de um não esconde nem atrasa os outros (cada um com seu aviso e "Try again"; o de `special-dates` diz "Could not load birthdays and holidays.").
  - **Grade:** além do ponto de evento (`.calendar-dot`) e do losango da conta (`.calendar-bill-mark`), duas marcas novas dentro de `.calendar-marks`, ambas `aria-hidden`: `.calendar-birthday-mark` (círculo vazado, cor de destaque) e `.calendar-holiday-mark` (traço horizontal curto, cor neutra escura; forma diferente do losango da conta, não só a cor). O `aria-label` do dia passa a contar também aniversários e feriados (ex.: "15, 1 event, 1 bill, 1 birthday, 1 holiday").
  - **Painel do dia:** ordem aniversários, feriados, contas, eventos. Aniversários e feriados com rótulo "All day" e o texto de `title`, só leitura (sem editar nem excluir).
  - **Vazio:** "No events on this day." só aparece se o dia não tiver eventos, contas nem datas especiais.
  - **Testes:** `frontend/tests/calendar-support.ts` ganha uma rota padrão para `**/families/me/calendar/special-dates**` que responde `[]` e um gancho `onSpecialDates`, no padrão de `onEvents` e `onBills`, para os testes da 028 e da 030 não verem o aviso de falha e para o SC-002 contar as requisições por mês.

## Validação

- **Backend**: `BrazilianHolidays` de 2024 a 2030 (Páscoa e Sexta-feira Santa conhecidas, 20 nov antes de 2024 ausente); aniversários (29/02, ano de nascimento, membro sem data, membro de outra família não aparece, intervalo que cruza o ano); `special-dates` sem cookie dá 401, intervalo inválido dá 400, nada é gravado (SC-002); `PATCH` com data válida, nula, futura (com `Clock` fixo, incluindo a virada do dia em America/Sao_Paulo), anterior a 1900, formato inválido ("2020-13-40", texto) com code `INVALID_BIRTH_DATE`, e membro de outra família; `GET members` traz `birthDate`.
- **Frontend (Playwright com mocks, 360 px)**: US1 e US2 inteiras, uma única requisição `special-dates` por mês (SC-002), falha parcial nos dois sentidos, sem rolagem horizontal e alvos de 44 px.

## Alternativas

- **Eventos no Google para cada aniversário/feriado:** Grill Q2, opção B.
- **Biblioteca ou API externa de feriados:** dependência ou risco de indisponibilidade; a lista nacional é curta e estável.

## Riscos Técnicos

- **Dois endpoints por mês:** uma chamada extra, local e barata (sem Google).
- **Lista de feriados mudar por decreto:** Grill K3.
