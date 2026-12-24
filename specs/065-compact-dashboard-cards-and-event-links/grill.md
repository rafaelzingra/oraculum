# Grill: Feature 065 - Compact Dashboard Cards and Event Links

**Feature Branch**: `spec/065-compact-dashboard-cards-and-event-links`

**Status**: Ready for Solutions

**Base da análise**: Product Vision (Feature 065, Guardrails), `specs/058-fewer-boxes`, `specs/060-notification-read-and-event-details`, `DashboardPage.tsx`, `StatCard.tsx`, `AgendaItem.tsx`, `services/dashboard.ts`, `services/agenda.ts`, `services/calendarDates.ts` (`calendarDestination`), `App.css`.

## Perguntas obrigatórias

- **Dependências reais**: 053, 057, 058 e 060 (destino `#calendar?day=...&event=...`) estão na ordem do roadmap e concluídas ou já especificadas e implementadas. Sem BLOQUEIO.
- **Insumos externos**: nenhum. Sem conta, credencial ou dado real novo. O aceite com compromisso real do Google é do Rafael (SC-003) e não bloqueia.

## Limites Já Documentados

- **D1 - Critical**: sem mudança de API, banco ou calendário; reaproveita o destino da 060.
- **D2 - Critical**: compromisso leva dia e id; os demais só o dia; multidia em andamento abre em hoje.
- **D3 - Critical**: a linha inteira é o alvo (44 px mínimo) e funciona pelo teclado.
- **D4 - Important**: não mudar o conteúdo, as cores, a ordem nem o destino dos cartões, nem os filtros.

## Questões Resolvidas

- **Q1 - Layout do cartão**: Decidido no modo autônomo (2026-12-23), revisar: opção A, o emoji (cerca de 1.1rem) e o título numa linha só, o emoji antes do título, e o título pode quebrar em mais linhas sem empurrar o emoji; número e nota embaixo, como hoje. Alternativas: B) emoji no canto direito (o pedido é "à esquerda do título"); C) remover o emoji (perde o reconhecimento rápido).
- **Q2 - Largura da grade**: Decidido no modo autônomo (2026-12-23), revisar: opção A, 2 por 2 abaixo de 1024 px e quatro lado a lado a partir de 1024 px (hoje o corte é 720 px). Em 768 px, o conteúdo com o menu lateral tem menos de 720 px úteis, o que quebra as palavras. Alternativas: B) subir o corte só para 900 px (ainda aperta com menu lateral e nome longo em inglês); C) manter 720 px e reduzir a fonte (ilegível).
- **Q3 - O que é o link da linha**: Decidido no modo autônomo (2026-12-23), revisar: opção A, um `<a href="#calendar?...">` que ocupa a linha inteira, com o mesmo `navigate` do Dashboard (pushState e `hashchange`), para voltar levar ao Dashboard e para Ctrl, Shift e botão do meio abrirem nova aba. Alternativas: B) `<button>` com `onClick` (perde nova aba e semântica de link); C) só o título clicável (alvo pequeno).
- **Q4 - Sinal de que abre algo**: Decidido no modo autônomo (2026-12-23), revisar: opção A, "›" na ponta da linha, na cor atenuada, decorativo (`aria-hidden`); a hora ou o relativo ("amanhã, 10:00") continua à esquerda dele. Alternativas: B) sublinhar o título (pesa na lista); C) sem sinal (o pedido quer um).
- **Q5 - Linha de conta e de feriado**: Decidido no modo autônomo (2026-12-23), revisar: opção A, também são links, só com o dia (a 066 trata a anotação e a ação nelas). Alternativas: B) só compromisso clicável (o pedido inclui os quatro tipos).
- **Q6 - Destino de compromisso que o Google já apagou ou concluiu**: Decidido no modo autônomo (2026-12-23), revisar: opção A, vale o que a 060 já faz (abre só o dia, sem erro). Alternativas: B) aviso novo no Dashboard (fora de escopo).

## Riscos

- **K1 - Minor**: o Dashboard guarda `AgendaItemData` em memória; um compromisso apagado depois da leitura abre só o dia (Q6). Aceito.
- **K2 - Minor**: em 1024 px com menu lateral, quatro cartões podem apertar em inglês. Mitigação: o teste de largura cobre 1024 e 1440 px nos dois idiomas; se quebrar, o corte sobe.
