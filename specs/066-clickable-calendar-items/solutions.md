# Solutions: Feature 066 - Clickable Calendar Items

**Feature Branch**: `spec/066-clickable-calendar-items`

**Inputs**: [spec.md](spec.md), [grill.md](grill.md)

## Decisão

Backend: uma tabela e um endpoint para a anotação, e dois campos novos na leitura de datas especiais. Frontend: `CalendarEventItem` (ações na linha), `CalendarDayItems` (feriado, aniversário e conta), `FamilyCalendar` (foco de "Vem aí"), `AgendaItem` e `App.css`. Sem dependência nova.

## Contrato de API

- `GET /families/me/calendar/special-dates?from&to` (existente): cada item ganha `ref` e `note`. `ref` é a chave do feriado (a mesma chave de mensagem de `BrazilianHolidays`) ou o id do membro (aniversário); `note` é a anotação da data ou `""`.
- `PUT /families/me/calendar/special-dates/note`, corpo `{ "date": "YYYY-MM-DD", "kind": "BIRTHDAY" | "HOLIDAY", "ref": "...", "note": "texto" }`:
  - `200` com `{ date, kind, ref, note }`; o texto é aparado (trim); `note` vazio apaga e devolve `note: ""`. Idempotente.
  - `400` com código `calendar.note_invalid` quando `note` passa de 500 caracteres ou quando `date`, `kind` e `ref` não são uma data especial real da família (aniversário de membro de outra família, feriado que não cai naquele dia).
  - `401` e `403` como nas demais rotas do calendário.
- Mensagem `calendar.note_invalid` nova em `messages_pt.properties` e `messages_en.properties` (texto do 400 acima).
- Não há endpoint para ler anotação à parte: `note` vem dentro do `GET` de datas especiais, então uma falha de leitura é a falha já existente desse `GET` (feriados e aniversários inteiros não carregam, com a mensagem de erro atual).

## Dados

Migration nova (próxima versão livre, `CREATE TABLE IF NOT EXISTS`): `calendar_date_note (id UUID PK, family_id UUID NOT NULL FK family ON DELETE CASCADE, date DATE NOT NULL, member_id UUID NULL FK family_member ON DELETE CASCADE, holiday_key VARCHAR(80) NULL, note VARCHAR(500) NOT NULL, updated_at TIMESTAMPTZ NOT NULL)`. `CHECK` de exatamente um entre `member_id` e `holiday_key`; dois índices únicos parciais: `(family_id, date, member_id)` e `(family_id, date, holiday_key)`. O aniversário usa `member_id` (a exclusão do membro apaga a anotação); o feriado usa a chave. A gravação é um upsert por esses índices. Isolamento por `family_id` segundo a constituição.

## Backend

`SpecialDatesService.between` junta as anotações da família no período numa única consulta e preenche `ref` e `note`; `Birthdays.Person` e `Birthdays.Birthday` passam a carregar o id do membro (`UUID memberId`), que vira o `ref` do aniversário; o `ref` do feriado vem da chave de `BrazilianHolidays`. Um `CalendarNoteService` valida a data especial (reusa `Birthdays.between` e `BrazilianHolidays.between` do dia) e grava ou apaga. O controller só roteia.

## Frontend

- **Compromisso (`CalendarEventItem`)**: a linha é `check | resumo | ações`. No toque, tocar no resumo ou deslizar (057) alterna as ações na ponta da própria linha (`calendar-event-actions` dentro de `calendar-event-row`, com o resumo em `flex: 1` e quebra de nome); com mouse (`usePointerFine`, 061) as ações já ficam visíveis. O bloco `calendar-event-details` só existe quando há descrição. A confirmação troca os dois ícones pelos botões "Excluir" e "Manter" ("Delete" e "Keep" em inglês, os textos já existentes das 043 e 030) na ponta (Q9), com o `aria-label` atual do botão de apagar.
- **Feriado e aniversário (`CalendarDayItems`)**: um componente de linha com botão de resumo (`aria-expanded`), "📝" depois do nome quando `note` não é vazio, lápis na ponta (sempre visível em mouse) e, aberto, o texto ou "Sem anotação" embaixo. O lápis troca o texto por `textarea` (`maxLength` 500, contador), "Salvar" e "Cancelar". `services/calendar.ts` ganha `saveSpecialDateNote` (PUT acima); em sucesso o `FamilyCalendar` atualiza o `SpecialDate` no `specialByMonth`; em falha mostra `Message` de erro na linha e mantém o texto. Chaves de i18n novas em pt e en (paridade e `no-literal-text`).
- **Conta**: a linha usa a mesma estrutura do compromisso (resumo, ações na ponta, confirmação na linha); o lápis abre o `BillReminderForm` e a lixeira chama `deleteBillReminder`, como `BillReminderList`.
- **"Vem aí"**: o `AgendaItem` ganha o modo `onSelect(item)`: um `<button>` de linha inteira (`min-height: 44px`, "›" decorativo), sem `href`, que não conflita com o modo `href` da 065. O `FamilyCalendar` trata `onSelect` com `setView(viewOf(item.day))`, `setSelected(item.day)`, `setFocusItem({ kind, ref })` e `setDayOpen(true)`. O `focusId` atual vira `focusItem` (tipo e id), e as linhas da janela recebem `focused` para abrir descrição ou anotação e rolar até elas. A janela devolve o foco ao elemento ativo no momento da abertura (a linha tocada) se ele ainda estiver no documento (`opener?.isConnected`). Se a linha saiu da lista (a troca de mês refaz o "Vem aí", que usa só os itens do mês visível e a próxima ocorrência da conta), o foco vai para o título da seção "Vem aí" (`tabIndex={-1}`). O `FamilyCalendar` passa à janela `returnFocus`, que acha a linha equivalente da lista atual (`data-agenda-id` do botão) ou o título; ele vale antes do elemento ativo na abertura, que já pode ser o `body` quando a troca de mês desmonta a lista. O teste cobre os dois casos: mesmo mês (linha) e mês diferente (título).
- **`ref` nos itens**: `SpecialDate` (front) ganha `ref` e `note` (iguais ao contrato) e `AgendaItemData` ganha `ref?: string`. `eventItem` preenche `ref` com o id do compromisso, `billItem` com `bill.id` (os ids compostos atuais, `${kind}-${date}-${title}` e `${bill.id}-${day}`, continuam só como chave de lista) e `specialItem` com `SpecialDate.ref`. `focusItem` vira `{ kind, ref }` e as linhas da janela comparam `kind` e `ref`.

## Testes

- Backend: serviço de anotação (upsert, vazio apaga, 500 e 501 caracteres, data especial inexistente, outra família recusada, cascata na exclusão do membro, outro ano sem anotação) e o controller; chaves de feriado fixadas.
- Playwright com a API simulada: compromisso no toque e no mouse (sem linha extra, altura igual, descrição só quando existe, confirmação na linha, erro do Google); feriado e aniversário (ler, escrever, apagar, "📝", erro ao salvar); conta (lápis, lixeira, confirmação); "Vem aí" nos quatro tipos, outro mês, foco de volta, teclado; 360 e 1440 px, dois temas, pt e en, alvos de 44 px.
- Unitários: ajustes dos specs da 057, 060 e 061 afetados.
