# Grill: Feature 061 - Calendar on Web and Mobile Menu

**Feature Branch**: `spec/061-calendar-on-web-and-mobile-menu`

**Status**: Ready for Solutions

**Base da análise**: Product Vision (Feature 061, Guardrails), `specs/057-calendar-day-window`, `specs/059-event-icons`, `FamilyCalendar.tsx`, `CalendarEventItem.tsx`, `CalendarPage.tsx`, `Layouts.tsx`, `App.css` (`.calendar-layout`, `.calendar-day`, `.sidebar` no celular), `docs/ui-guidelines.md`.

## Perguntas obrigatórias

- **Dependências reais**: 021, 043, 053, 057 e 059 estão concluídas (a 059 já devolve `emoji` e a 057 já tem a exclusão na janela do dia). Sem BLOQUEIO para escrever e implementar.
- **Insumos externos**: nenhuma conta nova. O aceite SC-004 (apagar evento real com o Google conectado) é do Rafael e não bloqueia, como o da 059. O `deleteEvent` do backend já trata 404 e 410 como sucesso e usa `sendUpdates=none`; a falha só aparece no Google real.

## Limites Já Documentados

- **D1 - Critical**: sem backend novo, rota nova ou mudança de regra de edição (043, 057); só interface.
- **D2 - Critical**: mouse ou toque segue o tipo de ponteiro, não a largura (Product Vision); lixeira em evento de vários dias, sem lápis.
- **D3 - Important**: alvos de 44 px, dois temas e idiomas, `docs/ui-guidelines.md` (a regra da barra rolável já está em "Shell").
- **D4 - Important**: celular (720 px ou menos) do calendário continua como está.

## Questões Resolvidas

- **Q1 - Nome dos itens no dia do mês, no computador**: Decidido no modo autônomo (2026-12-23), revisar: opção A, mostrar emoji e nome de até dois itens por dia e "+N" para o resto, só acima de 720 px; no celular, só emoji. Alternativas: B) só emoji maior (legível, mas obriga abrir o dia para saber o que é); C) nome de todos os itens (estoura o dia).
- **Q2 - Largura em que "Vem aí" vai para o lado**: Decidido no modo autônomo (2026-12-23), revisar: opção A, a partir de 1100 px, coluna de 320 px à direita e o mês com o resto; abaixo, embaixo do mês. Alternativas: B) manter os 900 px de hoje (o mês ficaria com cerca de 560 px, apertado para nomes); C) sempre embaixo (perde o aproveitamento de tela larga).
- **Q3 - Como detectar mouse**: Decidido no modo autônomo (2026-12-23), revisar: opção A, `matchMedia('(any-pointer: fine)')` num hook, que reage à mudança (mouse plugado depois); aparelho com os dois mostra os botões. Alternativas: B) `hover: hover` (tablet com teclado e trackpad falha); C) largura da tela (contraria o Product Vision).
- **Q4 - Barra inferior**: Decidido no modo autônomo (2026-12-23), revisar: opção A, rolagem horizontal nativa (`overflow-x: auto`), destinos de 72 px fixos, fonte de 11 px, sem barra de rolagem visível, com máscara de esmaecer nas bordas que ainda têm conteúdo (sinal de continuação, sem depender de JavaScript pesado) e `scrollIntoView` do destino atual ao mudar a seção. Em 360 px cabem cerca de 4,7 destinos, então sempre há um cortado. Alternativas: B) setas nas pontas (mais toque e mais peças); C) menu "Mais" (reordena e junta destinos, fora de escopo).
- **Q5 - Linha do compromisso com botões visíveis**: Decidido no modo autônomo (2026-12-23), revisar: opção A, com ponteiro fino o lápis e a lixeira ficam na linha, à direita do nome, e a lista de detalhes só traz a descrição; confirmação abre embaixo da linha, como hoje. Alternativas: B) revelar ao passar o mouse (não resolve teclado nem tela mista, e o problema é justamente não ver); C) botão "⋯" (mais um clique para apagar).
- **Q6 - Altura do mês no computador**: Decidido no modo autônomo (2026-12-23), revisar: opção A, altura do dia pelo espaço da tela (`clamp(80px, calc((100dvh - 330px) / 6), 140px)`; 330 px é a estrutura medida em volta da grade: topbar, padding, título, barra do mês, dias da semana e gaps; sem piso alto que force rolagem), para seis semanas caberem em 900 px com dia de cerca de 95 px. Alternativas: B) altura fixa de 110 px (estoura telas baixas); C) altura pelo conteúdo (meses ficam com alturas diferentes).
- **Q7 - Ordem dos itens no dia do mês**: Decidido no modo autônomo (2026-12-23), revisar: opção A, compromissos primeiro (o que o usuário gerencia), depois aniversários e feriados, depois contas; igual em Spec, Solutions e no teste de `dayItems`. Alternativas: B) a ordem atual do código (aniversários e feriados, contas, compromissos), que esconde compromissos atrás do "+N"; C) contas primeiro (urgência financeira).

## Riscos

- **K1 - Minor**: a barra rolável pode tirar o contraste do destino atual na máscara de borda; conferir nos dois temas.
- **K2 - Minor**: o teste de rolagem horizontal da página (`mobile-experience.spec.ts`) precisa continuar passando com a barra rolando por dentro.
- **K3 - Minor**: se a exclusão falhar no Google real (aceite), a causa fica no cliente REST do backend e a correção entra aqui.
