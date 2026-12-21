# Grill: Feature 060 - Notification Read and Event Details

**Feature Branch**: `spec/060-notification-read-and-event-details`

**Status**: Ready for Solutions

**Base da análise**: Product Vision (Feature 060, Guardrails), `specs/047-notifications`, `specs/057-calendar-day-window`, `NotificationBell.tsx`, `useNotifications.ts`, `services/notifications.ts`, `services/notificationReads.ts`, `Layouts.tsx`, `FamilyCalendar.tsx`, módulo `notification` do backend, `infra/cdn.tf`.

## Perguntas obrigatórias

- **Dependências reais**: 047 (sino), 049 e 057 (janela do dia) estão concluídas. Sem BLOQUEIO.
- **Insumos externos**: nenhum novo. A causa em produção pode exigir logs da Lambda ou a aba de rede, que só o Rafael acessa; se o local reproduzir, não precisa. Se não reproduzir e faltar o log, o aceite SC-003 é dele. Não bloqueia a escrita da spec nem do código.

## Limites Já Documentados

- **D1 - Critical**: a parte do lido é correção da 047; reproduzir com backend real e registrar a causa antes de corrigir (Product Vision).
- **D2 - Critical**: janela da 057 por cima do calendário, já no dia, com compromisso e descrição; lista e despensa seguem às telas de hoje.
- **D3 - Critical**: formato da data segue o idioma da 044 (ex.: "sáb, 20/12 às 10:00").
- **D4 - Important**: não mudar quais avisos existem, o visual do lido nem o tempo na lista; não abrir o formulário pelo aviso.

## Questões Resolvidas

- **Q1 - Como achar a causa**: Decidido no modo autônomo (2026-12-19), revisar: opção A, reproduzir primeiro com o backend real num spec de integração do Playwright (como `catalog-integration`), sem `page.route` nas leituras; só então corrigir, guiado pelo que o teste mostrar; hipóteses em [Solutions](solutions.md#causa-do-não-lido). Alternativas: B) corrigir a hipótese mais provável sem reproduzir (arrisca tratar o sintoma errado).
- **Q2 - Quando fechar o painel e navegar**: Decidido no modo autônomo (2026-12-19), revisar: opção A, o toque marca o aviso na hora (otimista), espera a resposta da gravação (curta) e só então fecha o painel e navega; se falhar, desfaz, mantém o painel aberto e mostra o erro, sem navegar (o aviso continua disponível para tentar de novo). Alternativas: B) navegar já e mostrar o erro no destino (exige canal de erro fora do sino); C) navegar já e só desfazer (a pessoa não vê o erro, como hoje).
- **Q3 - Compromisso do aviso na janela**: Decidido no modo autônomo (2026-12-19), revisar: opção A, o compromisso do aviso vem aberto (descrição e ações) e rolado para a vista; os demais do dia ficam fechados. Alternativas: B) só abrir o dia (a pessoa procura o item); C) abrir só aquele compromisso sem a lista (esconde o resto do dia).
- **Q4 - Como o destino diz o dia**: Decidido no modo autônomo (2026-12-19), revisar: opção A, hash `#calendar?day=YYYY-MM-DD&event=<id>` (`event` só em compromisso), lido uma vez pelo calendário e removido do endereço, para recarregar e voltar não reabrirem a janela. Alternativas: B) estado em memória entre telas (perde com recarregar e abrir em nova aba); C) `sessionStorage` (estado escondido e difícil de testar).
- **Q5 - Data nos avisos de aniversário, feriado e conta**: Decidido no modo autônomo (2026-12-19), revisar: opção A, mostram só a data, sem horário; relativo ("amanhã") continua ao lado do título. Alternativas: B) trocar o relativo pela data (o relativo é útil, a 047 o definiu).
- **Q6 - Compromisso de vários dias ou que já começou**: Decidido no modo autônomo (2026-12-19), revisar: opção A, usa o dia que o aviso já usa (`day`, primeiro dia na janela); mostra a data e, só se o compromisso tem horário e começa nesse dia, o horário de início. Alternativas: B) intervalo completo (texto longo para 360 px).
- **Q7 - Chave do aviso e leituras antigas**: Decidido no modo autônomo (2026-12-19), revisar: opção A, as chaves não mudam; a data é só texto de exibição, então o que já foi lido continua lido. Alternativas: B) incluir a data na chave (perde as leituras existentes).
- **Q8 - Aviso tocado sem calendário conectado**: Decidido no modo autônomo (2026-12-21), revisar: opção A, com o calendário não conectado ou a reconectar, o destino com dia abre a janela do dia com aniversários, feriados e contas (não dependem do Google), sem compromissos e sem botões de adicionar, com o painel de conectar atrás. Alternativas: B) ficar só na tela de conectar (o toque não mostra o que o aviso anunciou); C) a mesma janela com os botões de adicionar (comportamento novo, fora do escopo).

## Riscos

- **K1 - Important**: a causa pode estar só em produção (CloudFront, Lambda, `SnapStart`, token). Mitigação: se o teste local passar, ler logs da Lambda e a rede do navegador, e registrar no Solutions; sem isso, o aceite SC-003 fecha com o Rafael.
- **K2 - Minor**: esperar a gravação atrasa a navegação em rede lenta. Aceito por ser curto e por tornar o erro visível; o aviso já aparece lido durante a espera.
