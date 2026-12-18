# Grill: Feature 043 - Calendar Event Deletion

**Feature Branch**: `spec/043-calendar-event-deletion`

**Status**: Ready for Solutions

**Base da análise**: Product Vision (Feature 043, Guardrails), specs 028 e 030 (Solutions), `CalendarController`, `CalendarService`, `GoogleCalendarClient`, `GoogleCalendarRestClient`, `FamilyCalendar.tsx`, `BillReminderList.tsx` e `services/calendar.ts`.

## Perguntas obrigatórias

- **Dependências reais**: só a 028 (Calendar), concluída e em `develop`. Implementável agora, sem feature posterior.
- **Insumos externos**: nenhum novo. A chamada `events.delete` usa o calendário e o escopo `calendar.app.created` que a 028 já obtém (o calendário "Oraculum - <família>" foi criado pelo app, então o escopo cobre a exclusão). A validação real no Google é o aceite do Rafael (T006), como na 028. Sem BLOQUEIO.

## Limites Já Documentados

- **D1 - Critical**: Só excluir evento do calendário da família, sempre com confirmação; sem editar, sem outras agendas, sem desfazer/lixeira, sem lote (Product Vision).
- **D2 - Important**: Os eventos nunca são gravados no app (028); a exclusão também não persiste nada.
- **D3 - Important**: Backend sem estado e sem tabela nova (ADR-002); a chamada ao Google usa o token do dono da conexão, como o resto do Calendar.
- **D4 - Important**: Nunca devolver nem registrar o corpo de erro do Google (regra da 028).

## Questões Resolvidas

- **Q1 - Quem pode apagar**: Decidido no modo autônomo (2026-12-14), revisar: opção A, qualquer usuário da família apaga qualquer evento do calendário (a 028 compartilha o calendário como `writer` com todos, então todos já podem apagar no Google). Alternativas: B) só o autor (exige o app gravar o autor numa propriedade do evento, não cobre eventos criados no Google e muda a 028).
- **Q2 - Evento recorrente**: Decidido no modo autônomo (2026-12-14), revisar: opção A, apaga só a ocorrência exibida (o `id` de instância que a 028 já recebe com `singleEvents=true`); a série inteira continua no Google. O app não cria recorrentes, e o contrato de eventos não muda. Alternativas: B) apagar a série (`recurringEventId`, exige campo novo no contrato e risco de apagar mais do que o usuário viu); C) perguntar na confirmação (um segundo fluxo para um caso que só nasce no Google).
- **Q3 - Falhas do Google**: Decidido no modo autônomo (2026-12-14), revisar: opção A, 404 e 410 do Google (evento já apagado) contam como sucesso e o evento some da tela; qualquer outra recusa vira 502 e a tela mostra "Could not delete the event. Try again." com o evento mantido; 409 (reconectar) leva ao estado de reconectar da 028. Alternativas: B) tratar 404 como erro (o usuário veria erro para algo que já está como ele quer).
- **Q4 - Confirmação**: Decidido no modo autônomo (2026-12-14), revisar: opção A, confirmação inline no próprio item, como "Bills" da 030 (botão "Delete", depois "Delete" de confirmação e "Cancel"). Alternativas: B) diálogo modal (padrão novo no app).
- **Q5 - Depois de excluir**: Decidido no modo autônomo (2026-12-14), revisar: opção A, remove o evento da lista em memória de todos os meses carregados, sem nova leitura ao Google (atende "sem recarregar o mês"). Alternativas: B) reler o mês (uma chamada a mais e a tela pisca).

## Riscos

- **K1 - Minor**: Evento recorrente: apagar a ocorrência deixa as demais; quem quer a série apaga no Google. Aceito (Q2).
- **K2 - Minor**: Eventos de um mesmo `id` aparecem em mais de um dia (vários dias): a remoção por `id` tira de todos os dias, que é o esperado.

## Itens para Solutions

- Rota, validação do `eventId` e mapeamento de erros.
- Chamada `events.delete` no client e no fake de teste.
- Confirmação e remoção local na tela.

## Recommendation

**Ready for Solutions**

Q1 a Q5 decididas no modo autônomo para revisão do Rafael. Sem BLOQUEIO.
