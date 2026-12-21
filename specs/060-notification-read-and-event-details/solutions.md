# Solutions: Feature 060 - Notification Read and Event Details

**Feature Branch**: `spec/060-notification-read-and-event-details`

**Inputs**: [spec.md](spec.md), [grill.md](grill.md)

## Decisão

Sem endpoint, migration ou dependência nova. Frontend: o sino passa a esperar a gravação antes de navegar, o aviso ganha a data, e o calendário abre a janela da 057 a partir do endereço do aviso. O backend só muda se a reprodução (abaixo) apontar para ele. O contrato de leituras da 047 (`GET` e `PUT /users/me/notification-reads`) fica como está.

## Causa do não lido

A leitura do código não achou defeito direto: o clique chama `markRead`, a chave é estável e o endpoint grava. Passos, nesta ordem (Q1):

1. Teste de integração do Playwright (padrão `catalog-integration.spec.ts`) contra o backend real, sem `page.route` nas leituras. Compromisso não serve: vem do Google por OAuth e não se cria no teste. Usa um aviso que o backend grava sozinho: cria por `page.request` uma conta (`bill`) com vencimento dentro da janela de avisos, toca no aviso, reabre o sino, recarrega e relê; um segundo contexto da mesma conta confere o lido. Deve falhar antes da correção, se a causa reproduzir localmente. Avisos de compromisso ficam nos testes com simulação do Google.
2. Hipóteses a conferir, em ordem:
   - **H1, corrida**: o painel fecha e a navegação remonta o sino (`NotificationBell` e `useNotifications` novos, `pending` zerado); a releitura de montagem (`GET`) volta antes de o `PUT` confirmar e traz a chave de fora.
   - **H2, gravação falha em produção**: o `PUT` volta diferente de 204 (rota, método ou cabeçalho pelo CloudFront e Function URL) e a falha some porque o painel já fechou (`markFailed` fica no sino que fecha).
   - **H3, chave**: `event:<id>:<dia>` do Google com formato inesperado, ou acima de 200 caracteres (`MAX_KEY_LENGTH`) e cortada de forma diferente entre gravar e ler.
3. Registrar no PR a causa confirmada e corrigir só ela. A mudança do Q2 elimina H1 e torna H2 visível, mesmo se a causa for outra.
4. **Caminho alternativo (não bloqueia a T002)**: se o teste real passar localmente, ele entra como regressão verde, junto do teste do Q2 (PUT falhando, painel aberto, mensagem visível). O PR registra "causa não confirmada localmente"; logs da Lambda e aba de rede em produção ficam com o Rafael (SC-003). A T002 segue com a mudança do Q2.

**Resultado (T001)**: o teste real passou antes da correção; causa não confirmada localmente (passo 4).

## Sino

- `NotificationBell.openNotice`: marca o aviso (otimista, como hoje), `await markRead` e só então `setOpen(false)` e `onOpenTarget`; com Ctrl ou Shift o navegador abre a nova aba como hoje (sem `preventDefault`), mas o painel também só fecha depois da gravação com sucesso.
- Botão do meio não dispara `click`: o link ganha `onAuxClick`, só para `button === 1`, com a mesma marcação e o mesmo fechamento após gravar, sem `preventDefault` (a nova aba abre sozinha).
- `useNotifications.markRead` passa a devolver `true` se todos os lotes gravaram. Com `false`: desfaz o lido (já faz), `markFailed` fica visível e o painel não fecha nem navega.
- `markFailed` limpa ao tocar de novo em qualquer aviso ou em "Marcar todos".
- "Marcar todos como lidos" não muda.

## Data no aviso

- `AppNotification` ganha `dateLabel?: string` e `eventId?: string`; os tipos `event`, `special` e `bill` preenchem `dateLabel` a partir de `day` e, só em `event` com horário que começa em `day`, do horário de início (Q5, Q6). `list`, `pantry` e `suggestion` não têm `dateLabel`.
- Formatação em `i18n/format.ts` (idioma da 044): dia da semana curto, dia e mês numéricos, por exemplo "sáb, 20/12" (pt) e "Sat, 12/20" (en), mais `notifications.at` ("às" / "at") e a hora.
- `NotificationBell` mostra o título, o relativo já existente (`when`) e, em segunda linha menor, a data. A chave do aviso não muda (Q7).

## Destino do aviso

- `NotificationTarget` ganha o formato `#calendar?day=YYYY-MM-DD` com `&event=<id>` (id em `encodeURIComponent`) só para `event`; `list`, `suggestion` e `pantry` mantêm os alvos atuais.
- `viewFromHash` ignora a parte depois de `?` para resolver a tela (`#calendar?...` abre `calendar`).
- `CalendarPage` lê `day` e `event` do hash ao montar e em `hashchange`, valida `day` (`YYYY-MM-DD` real) e troca o hash por `#calendar` com `replaceState`, para recarregar ou voltar não reabrir (Q4). Guarda o destino em estado até a janela ser fechada; enquanto o status do calendário não chega, o destino espera.
- Conectado: `FamilyCalendar` recebe o destino, posiciona `view` e `selected`, abre a janela (`dayOpen`), guarda `event` como "compromisso em foco" e, ao fechar, avisa `CalendarPage` para descartar o destino.
- O foco do compromisso só é resolvido depois que o mês do dia termina de carregar. Se a leitura falhar, abre só o dia com o erro da 057; se o item não existe mais ou está feito, abre só o dia. Em ambos, sem erro novo. Fechar a janela segue a 057 (foco volta ao dia).
- Com o calendário já aberto, o destino relê o mês do dia, as datas especiais e as contas, sem esvaziar a tela, e esquece erros antigos; o foco espera essa leitura e, se ela falhar, o que já havia continua, com o erro, sem compromisso aberto.
- O `popstate` do `history.back()` disparado pela própria janela é consumido por um ouvinte independente dela, para o próximo "voltar" valer.
- Não conectado ou a reconectar (Q8), inclusive quando a reconexão só é descoberta na leitura dos eventos e o `FamilyCalendar` desmonta: `CalendarPage` mantém o painel de conectar ou reconectar e abre por cima o `CalendarDayDialog` no dia, com aniversários, feriados (`listSpecialDates` do dia) e contas do dia (`listBillReminders`), que não dependem do Google. Sem compromissos e sem botões de adicionar. Os itens são os mesmos da janela da 057 (extrair para componente comum). Mostra carregando e o erro das leituras; sem itens, no lugar do dia vazio vai o texto já existente `calendar.connect_hint` ou `calendar.reconnect_notice`. Fechar descarta o destino.
- Na troca de uma janela por outra (reconexão descoberta na leitura), `CalendarDayDialog` adia o `history.back()` um instante e a nova janela reaproveita a entrada de histórico.

## Ajuste em 360 px

Pedido do orquestrador, a partir dos prints desta feature. Só CSS (`App.css`).

- Cabeçalho, até 400 px: o logo (nome, ícone e espaço entre eles) fica menor, para o nome não encostar no botão de idioma.
- Barra inferior, até 440 px: rótulos com fonte menor e letras mais juntas; a coluna acompanha um rótulo longo quando há o item Admin, sem cortá-lo.
- Teste: `frontend/tests/mobile-experience.spec.ts` confere os rótulos da barra em pt e en, com e sem Admin (o respiro do cabeçalho está em `calendar-notice.spec.ts`).

## Testes

- Playwright de integração (sem simular leituras): lido persiste ao reabrir, recarregar e com segundo contexto da mesma conta.
- Playwright com simulação: `PUT` falha, painel fica aberto, mensagem visível, aviso volta a não lido, e a mensagem some ao tocar de novo; "Marcar todos como lidos" continua funcionando e limpa a mensagem; Ctrl/Shift/botão do meio (`click({ button: 'middle' })`) marca o aviso e só fecha o painel após gravar; leitura do mês falha (abre só o dia com o erro da 057); compromisso inexistente ou feito (abre só o dia); calendário não conectado, a reconectar e reconexão descoberta na leitura (janela com aniversários, feriados e contas, sem compromissos, painel atrás, parâmetro limpo); datas pt e en; toque abre a janela no dia com o compromisso aberto; aviso de lista segue à tela da lista; recarregar não reabre.
- Unitários: `buildNotifications` (data, horário, vários dias, dia inteiro), `viewFromHash` com `?`, validação do `day`.
- Backend: só se a causa estiver nele, com teste que reproduz.
