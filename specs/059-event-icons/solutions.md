# Solutions: Feature 059 - Event Icons

**Feature Branch**: `spec/059-event-icons`

**Inputs**: [spec.md](spec.md), [grill.md](grill.md)

## Decisão

Campo `emoji` no compromisso (guardado em `extendedProperties.shared.emoji`), campo `emoji` nos feriados devolvido pelo backend, grade de emojis no formulário da 057 e `eventEmoji` passando a receber o emoji do item. Sem migration, rota, tabela ou dependência nova.

## Lista fixa de emojis (Grill Q1)

Chave de nome (`emoji.<chave>`, dicionários pt e en) e emoji, na ordem da grade:

- **Saúde**: `syringe` 💉, `stethoscope` 🩺, `pill` 💊, `tooth` 🦷.
- **Escola**: `backpack` 🎒, `books` 📚, `pencil` ✏️, `graduation` 🎓.
- **Festa**: `balloon` 🎈, `gift` 🎁, `party` 🎉, `cake` 🍰.
- **Viagem**: `plane` ✈️, `car` 🚗, `beach` 🏖️, `luggage` 🧳.
- **Dia a dia**: `star` ⭐, `heart` ❤️, `soccer` ⚽, `dog` 🐶, `cart` 🛒, `wrench` 🔧, `briefcase` 💼, `dinner` 🍽️.
- **Padrão** (`default`, 📌): remove a propriedade; não é gravado.

Backend: `CalendarEmojis` (constante com o conjunto dos 24 emojis). Frontend: `eventEmojis.ts` com grupos, chave e emoji. Um teste de cada lado confere a mesma lista (Grill K2).

## Contrato de API

Rotas e erros como na [057](../057-calendar-day-window/solutions.md#contrato-de-api); só muda o corpo e a resposta.

- `EventResponse` ganha `emoji` (um da lista ou `""`, nunca nulo), em `GET /events`, `POST /events`, `PUT /events/{eventId}` e `PATCH /events/{eventId}/done`. Valor gravado no Google fora da lista é lido como `""` (Grill Q5).
- `POST /events` e `PUT /events/{eventId}` aceitam `emoji` opcional no corpo: ausente, nulo ou `""` significa sem emoji (no `PUT` remove a chave); valor fora da lista: 400 `INVALID_REQUEST`, antes de chamar o Google, na mesma `validate(request)`.
- `SpecialDateResponse` ganha `emoji`: para `kind` feriado, o da tabela abaixo; para aniversário, `""` (o frontend mantém 🎂). Contrato de `kind` e `title` inalterado.

## Backend (módulo `calendar`)

- `GoogleCalendarClient.NewEvent` e `CalendarEvent` ganham `emoji`; `toEvent` lê `extendedProperties.shared.emoji` e descarta o que não está na lista.
- `createEvent` envia `extendedProperties.shared.emoji` só quando há emoji (somado ao que já enviar).
- `patchEvent` (057) envia `extendedProperties.shared` apenas com a chave `emoji`: o valor, ou `null` para remover. Nunca envia a chave `done`, que sobrevive à edição; `setDone` nunca envia `emoji`. O `patch` do Google mescla o mapa por chave (Grill K1).
- `BrazilianHolidays.Holiday` ganha `emoji`; `SpecialDatesService` o repassa. O genérico é 🎉 para chave sem entrada.
- `FakeGoogleCalendarClient` guarda e devolve `emoji`.

### Emojis dos feriados

| Chave | Feriado | Emoji |
| --- | --- | --- |
| `holiday.new_year` | Confraternização Universal | 🎆 |
| `holiday.good_friday` | Sexta-feira Santa | ✝️ |
| `holiday.tiradentes` | Tiradentes | 🇧🇷 |
| `holiday.labour_day` | Dia do Trabalho | 🛠️ |
| `holiday.independence_day` | Independência | 🇧🇷 |
| `holiday.aparecida` | Nossa Senhora Aparecida | 🙏 |
| `holiday.all_souls` | Finados | 🕯️ |
| `holiday.republic_day` | Proclamação da República | 🇧🇷 |
| `holiday.black_consciousness` | Consciência Negra | ✊ |
| `holiday.christmas` | Natal | 🎄 |
| outra chave | genérico | 🎉 |

## Frontend

- `types/calendar.ts`: `CalendarEvent.emoji` e `NewCalendarEvent.emoji` (string, `""` sem emoji) e `SpecialDate.emoji`; `services/calendar.ts` aceita o campo ausente como `""` (tolerância a backend antigo e a mocks), rejeita o que não for texto e o envia em `createCalendarEvent` e `updateCalendarEvent`.
- `eventEmoji.ts`: `AgendaItemData` ganha `emoji?`; `eventEmoji(kind, emoji?)` devolve `emoji` quando presente, senão o padrão do tipo: 📌 (compromisso), 💡 (conta), 🎂 (aniversário) e 🎉 (feriado). Regra única: o padrão de feriado no frontend é 🎉; o 🎄 só aparece quando vem no campo `emoji` do Natal, enviado pelo backend. `agenda.ts` (`eventItem`, `specialItem`), `dashboard.ts` e `AgendaItem` repassam o emoji do dado. Os avisos do sino (047) não mudam.
- `CalendarEventItem` (janela do dia, 057): mostra o emoji do compromisso (`event.emoji`, senão 📌) antes do nome, `aria-hidden`.
- `FamilyCalendar`: a marca de compromisso do dia usa o emoji do primeiro não feito por horário (dia inteiro antes), ou do primeiro se todos feitos (Grill Q3); a marca de feriado usa o emoji do primeiro feriado do dia; a lista da janela usa o emoji de cada item. A caixinha e o risco do "feito" ficam como na 057 (Grill Q7).
- Novo `EventEmojiPicker` dentro de `CalendarEventForm` (criar e editar compromisso): `role="radiogroup"` com nome do campo, uma `role="radio"` por emoji com `aria-label` do nome da lista, grupos com legenda, opção "padrão" primeiro, setas e Tab do radiogroup, alvo de 44 px, marcado com contorno e fundo (não só cor), quebra a 360 px sem rolagem horizontal. Em edição abre com o emoji atual marcado. Estilos em `App.css`, usando os tokens dos dois temas.
- Textos pt e en: `emoji.label`, `emoji.default`, `emoji.group.health|school|party|travel|daily`, `emoji.<chave>` de cada opção, nos dois dicionários.

## Validação

- **Backend (integração, fake do Google):** leitura com emoji da lista, ausente e desconhecido (vira `""`); `POST` e `PUT` com emoji, sem emoji (remove), com emoji fora da lista (400 sem chamar o Google); `PUT` não envia `done` e `PATCH done` não envia `emoji`; feriados com emoji da tabela e genérico para chave sem entrada (teste de `BrazilianHolidays`); aniversário com `""`. Teste do cliente REST: corpo com `extendedProperties.shared` só com a chave tocada e `null` ao remover. Teste da lista (24 emojis, sem repetição).
- **Frontend (unidade):** `eventEmoji` (emoji do dado, padrão por tipo, feriado sem emoji = 🎉, 🎄 só quando o dado traz); escolha do emoji do dia (primeiro não feito, todos feitos, dia inteiro); `eventEmojis.ts` igual à lista do backend.
- **Frontend (Playwright com mocks, 360 px, claro e escuro, pt e en):** grade no formulário de criar e de editar (marcada, trocar, voltar ao padrão, teclado), não aparece em conta; envio do emoji no corpo; emoji no dia do mês, na janela (linha de cada compromisso em `CalendarEventItem`), nos próximos e no Dashboard; dia com emojis diferentes; Ano Novo com 🎆 e Natal com 🎄; sem rolagem horizontal. Ajuste dos specs que esperavam 🎄 em todo feriado (`cozy-visual`: feriado de mock sem `emoji` passa a esperar 🎉 e Natal com `emoji` 🎄; `cozy-components`: `eventEmoji('holiday')` passa a ser 🎉) e dos mocks de evento e de data especial (agora com `emoji`).
- **Aceite real (SC-004):** do Rafael, com o Google real.

## Alternativas

- **Teclado de emoji do aparelho** (descartada: sem nome acessível, texto livre no evento, aparência varia).
- **Emoji do feriado no frontend pelo título** (descartada: depende do idioma).
- **Rota própria para o emoji** (descartada: é um campo do formulário que já existe).

## Riscos Técnicos

- Mesclagem de `extendedProperties.shared` pelo `events.patch` (Grill K1), coberta por teste e pelo aceite real.
- Lista duplicada em backend e frontend (Grill K2), mitigada por teste de paridade.
