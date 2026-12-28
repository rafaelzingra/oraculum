# Grill: Feature 081 - Grouped Notifications

**Feature Branch**: `spec/081-grouped-notifications`

**Status**: Ready for Solutions

**Base da análise**: Product Vision (Feature 081), `specs/047-notifications` (Q3, Q6), `specs/060-notification-read-and-event-details`, `services/notifications.ts`, `NotificationBell.tsx`, `useNotifications.ts`.

## Perguntas obrigatórias

- **Dependências reais**: 047, 049 e 060 concluídas. Sem BLOQUEIO.
- **Insumos externos**: nenhum.

## Limites Já Documentados

- **D1 - Critical**: sem dado novo; só frontend, com o que a lista já devolve (`addedByEmail`, `addedAt`, `addedByMe`).
- **D2 - Critical**: não mudar quando o aviso é criado nem a janela de 7 dias.
- **D3 - Important**: o "lido" gravado (chave por item, 047/060) continua valendo.

## Questões Resolvidas

- **Q1 - Critério de agrupamento**: Decidido no modo autônomo (2026-12-27), revisar: opção A, mesma pessoa (e-mail) e mesmo dia em America/Sao_Paulo, dentro da janela de 7 dias; um grupo por pessoa e dia. Alternativas: B) um grupo por pessoa na janela inteira (mistura dias e perde o "hoje"); C) grupo por intervalo de horas (regra difícil de explicar).
- **Q2 - Como o "lido" funciona no grupo**: Decidido no modo autônomo (2026-12-27), revisar: opção A, a chave gravada continua por item (`list:<id>:<addedAt>`); o grupo é lido só quando todos os itens estão lidos; tocar grava as chaves de todos os itens. Sem migration. Alternativas: B) chave do grupo (`dia+pessoa`), que não sabe de itens novos e quebraria o "volta a não lido"; C) chave do grupo com a contagem (perde as leituras existentes).
- **Q3 - O que o grupo parcialmente lido mostra**: Decidido no modo autônomo (2026-12-27), revisar: opção A, não lido com a contagem só dos itens não lidos; lido com o total. Alternativas: B) sempre o total (não mostra o que é novo, contra o resultado esperado).
- **Q4 - Nome curto**: Decidido no modo autônomo (2026-12-27), revisar: opção A, parte do e-mail antes do "@", cortada no primeiro ".", "_", "+" ou "-", com a primeira letra maiúscula; se o resultado não tiver nenhuma letra (vazio, só números ou símbolos), o e-mail inteiro. Não pede dado novo. Alternativas: B) a parte inteira antes do "@" (`marina.silva`, mais longa); C) novo campo de nome na conta (migration e tela, fora do escopo).
- **Q5 - Grupo de um item só**: Decidido no modo autônomo (2026-12-27), revisar: opção A, mantém o nome do produto ("Marina adicionou Leite à lista de compras"); o texto de contagem só vale de 2 itens em diante. Alternativas: B) sempre "1 item" (perde a informação útil).
- **Q6 - Posição e tempo na lista**: Decidido no modo autônomo (2026-12-27), revisar: opção A, o grupo ordena e mostra o relativo ("hoje", "ontem") pelo dia do grupo e desempata pelo item mais recente. Alternativas: B) pelo item mais antigo (empurra o grupo atualizado para baixo).

- **Q7 - Grupo com só 1 item não lido**: Decidido no modo autônomo (2026-12-27), revisar: opção A, vale a mesma regra do Q5 pela contagem mostrada: com 1 item não lido num grupo maior, o aviso diz o nome desse produto ("Marina adicionou Leite à lista de compras"). Alternativas: B) sempre "1 item" (não diz o que é o item novo).

## Riscos

- **K1 - Minor**: tocar num grupo grande grava muitas chaves; o `markRead` já grava em lotes (060), então não há limite novo.
- **K2 - Minor**: dois adultos com o mesmo nome curto no mesmo dia aparecem em avisos separados com o mesmo nome. Aceito; raro em família.
