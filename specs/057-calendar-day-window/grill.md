# Grill: Feature 057 - Calendar Day Window

**Feature Branch**: `spec/057-calendar-day-window`

**Status**: Ready for Solutions

**Base da análise**: Product Vision (Feature 057, Guardrails), `specs/043-calendar-event-deletion`, `specs/047-notifications`, `FamilyCalendar.tsx`, `CalendarEventItem.tsx`, `CalendarEventForm.tsx`, `CalendarPage.tsx`, `services/calendar.ts`, `agenda.ts`, `notifications.ts`, módulo `calendar` do backend (`GoogleCalendarClient`, `CalendarController`).

## Perguntas obrigatórias

- **Dependências reais**: 028, 029, 030, 043, 045, 048 e 053 estão concluídas (calendário, datas especiais, contas, exclusão, histórico recolhido, polimento, visual). A 047 (sino) existe e é afetada pelo "feito". Sem BLOQUEIO.
- **Insumos externos**: nenhuma conta nova; usa a conexão Google já existente. O escopo `calendar.app.created` deve permitir `events.patch` em eventos do calendário do app, mas só o Google real confirma: fica como aceite do Rafael (SC-004), não bloqueia a escrita da spec nem do código.

## Limites Já Documentados

- **D1 - Critical**: "feito" guardado em `extendedProperties.shared`, sem banco próprio; editar via `events.patch` (Product Vision).
- **D2 - Critical**: apagar segue a 043 (qualquer usuário, só a ocorrência, 404 e 410 sucesso, confirmação).
- **D3 - Critical**: aniversários, feriados e contas entram na lista sem caixinha e sem editar.
- **D4 - Important**: `docs/ui-guidelines.md` (foco preso, volta ao dia, 44 px, contraste), 053, dois temas e idiomas.

## Questões Resolvidas

- **Q1 - Feito e avisos**: Decidido no modo autônomo (2026-12-19), revisar: opção A, compromisso feito sai do sino (047) e dos próximos eventos, e continua riscado na lista do dia. Alternativas: B) continua nos dois, riscado (lembra algo já cumprido); C) sai só dos próximos.
- **Q2 - Editar recorrente**: Decidido no modo autônomo (2026-12-19), revisar: opção A, muda só a ocorrência exibida (`events.patch` no id de instância), como a 043 decidiu para apagar. Alternativas: B) mudar a série (exige `recurringEventId` no contrato e arrisca alterar mais que o exibido).
- **Q3 - Quem edita e marca**: Decidido no modo autônomo (2026-12-19), revisar: opção A, qualquer usuário da família, como na 043 (o calendário já é compartilhado como `writer`). Alternativas: B) só o autor (exige gravar autor no evento e não cobre eventos criados no Google).
- **Q4 - Descrição longa**: Decidido no modo autônomo (2026-12-19), revisar: opção A, descrição inteira como texto simples, com quebras de linha, rolando dentro da janela; HTML do Google nunca é interpretado. Alternativas: B) "ver mais" depois de algumas linhas (mais um toque e mais estado).
- **Q5 - Janela no celular**: Decidido no modo autônomo (2026-12-19), revisar: opção A, folha ancorada embaixo, até 90% da altura, que cresce para a tela cheia ao abrir o formulário; no desktop, centralizada com largura máxima de 480 px. Alternativas: B) sempre tela cheia (esconde o mês); C) altura fixa (formulário apertado).
- **Q6 - Evento de vários dias**: Decidido no modo autônomo (2026-12-19), revisar: opção A, o lápis não aparece quando `eventDays(event).length > 1` (vale também para evento com horário que atravessa a meia-noite) nem quando o fim não é posterior ao início no mesmo dia (ex.: 22:00 a 00:00); o formulário tem uma data só e editar encolheria o evento ou seria recusado; marcar e apagar continuam, e uma linha na descrição diz para ajustar no Google. Alternativas: B) permitir e encolher (perde dado); C) formulário com data final (campo novo, fora de escopo).
- **Q7 - Falha ao marcar**: Decidido no modo autônomo (2026-12-19), revisar: opção A, atualização otimista da caixinha, com desfazer e mensagem na linha se o Google recusar. Alternativas: B) esperar a resposta (a caixinha parece travada).
- **Q8 - Evento sumido (404 e 410 ao editar ou marcar)**: Decidido no modo autônomo (2026-12-19), revisar: opção A, `404 EVENT_NOT_FOUND`, a tela avisa e tira o evento da lista (ao contrário de apagar, aqui o usuário queria outra coisa). Alternativas: B) tratar como sucesso (esconderia a perda da edição).
- **Q9 - Deslizar**: Decidido no modo autônomo (2026-12-19), revisar: opção A, só para ponteiro do tipo toque, arrasto horizontal de pelo menos 56 px revela lápis e lixeira; tocar continua funcionando e é o caminho de teclado. Alternativas: B) sem deslizar (contraria a decisão do Rafael).
- **Q10 - Concorrência**: Decidido no modo autônomo (2026-12-19), revisar: opção A, vale a última gravação do Google, sem checagem de versão. Alternativas: B) `etag`/`If-Match` (complexidade para uma família pequena).
- **Q11 - Descrição acima de 2000 caracteres**: Decidido no modo autônomo (2026-12-19), revisar: opção A, o limite de 2000 da criação vale também no `PUT` (mesma validação); o formulário de edição mostra o erro `event.description_long` e não salva até a descrição ser reduzida, sem cortar nada sozinho. Alternativas: B) subir o limite no `PUT` (dois limites para o mesmo campo); C) cortar em silêncio (perde texto).

## Riscos

- **K1 - Minor**: o Google pode recusar `events.patch` em evento criado fora do calendário do app; aparece como mensagem clara e o evento fica como estava. Verificado no aceite real (SC-004).
- **K2 - Minor**: quem desfaz o "feito" direto no Google vê o estado só depois de reler (voltar ao app já relê o mês).
- **K3 - Minor**: eventos antigos não têm a propriedade: contam como não feitos.
