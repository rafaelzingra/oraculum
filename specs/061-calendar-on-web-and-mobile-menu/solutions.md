# Solutions: Feature 061 - Calendar on Web and Mobile Menu

**Feature Branch**: `spec/061-calendar-on-web-and-mobile-menu`

**Inputs**: [spec.md](spec.md), [grill.md](grill.md)

## Decisão

Só frontend (React e CSS). Sem rota, migration, dependência ou mudança no backend. O contrato de API da [057](../057-calendar-day-window/solutions.md#contrato-de-api) e da [059](../059-event-icons/solutions.md#contrato-de-api) não muda.

## Calendário no computador (US1)

- `FamilyCalendar`: "Vem aí" sai de dentro do `section.calendar-month` e vira irmão dele dentro de `.calendar-layout`, com `aria-label` próprio. O estado de carregamento e de erro do mês continuam no mês.
- `App.css`: `.calendar-layout` é uma coluna até 1099 px e, a partir de 1100 px, `grid-template-columns: minmax(0, 1fr) 320px` (Grill Q2). O bloco de 900 px (2fr 1fr) é removido.
- Dia do mês, acima de 720 px: `.calendar-day` ganha `min-height: clamp(80px, calc((100dvh - 330px) / 6), 140px)` (Grill Q6), alinhado ao topo, com o número do dia e a lista de itens. Até 720 px, o dia continua como hoje (44 px, só emoji).
- Itens do dia: função pura `dayItems(events, special, bills)` em `frontend/src/services/calendarDayItems.ts` (com a constante `DAY_ITEMS_SHOWN = 2`) devolve a lista ordenada de `{ kind, emoji, title }` juntando, nesta ordem única (Grill Q7): compromissos, depois aniversários e feriados, depois contas. O mês renderiza os dois primeiros (`.calendar-day-item`: emoji e título cortado com reticências) e `+N` (`.calendar-day-more`) para o resto. Esses itens e o "+N" ficam `aria-hidden`, como os marcadores de hoje; o nome acessível do botão continua o `aria-label` atual. No celular, os itens com nome ficam ocultos por CSS e vale o `.calendar-marks` de hoje (o mesmo conteúdo em dois blocos, um escondido por breakpoint; o escondido usa `display: none`).
- "Vem aí": `.calendar-upcoming` fica em cartão compacto (`panel`), com lista de linhas (já existe `.calendar-upcoming-list`), sem aumentar o corpo da fonte.

## Editar e apagar com mouse (US2)

- Hook `usePointerFine()` em `frontend/src/hooks/usePointerFine.ts`: `matchMedia('(any-pointer: fine)')` com `useSyncExternalStore` e escuta de `change` (Grill Q3); no teste, o Playwright escolhe o valor com `page.emulateMedia` ou contexto sem `hasTouch`.
- `CalendarEventItem`: com `usePointerFine()` verdadeiro, as ações (lápis, ou nota de vários dias, e lixeira) renderizam em `.calendar-event-actions` dentro de `.calendar-event-row`, numa terceira coluna, sempre visíveis. A descrição segue só no bloco de detalhes aberto pelo nome, e a confirmação ("Apagar", "Manter") abre embaixo da linha, no bloco de detalhes (`open = expanded || confirming`). Com `false`, o componente é o da 057, sem mudança. O swipe continua só para `pointerType === 'touch'`.
- `.calendar-event-row` passa a `grid-template-columns: 44px minmax(0, 1fr) auto` apenas com a classe `calendar-event-row--actions`; o título quebra em linhas e os botões (`IconButton`, 44 px) não encolhem.
- O erro de exclusão continua o `notice` do componente (`Message` de erro na linha), sem texto novo.
- Textos: reaproveita `calendar.edit`, `event.delete_aria`, `event.delete`, `event.keep` e `calendar.multi_day_note`; nenhuma chave nova para esta parte.

## Menu do rodapé (US3)

- `App.css` (bloco de 720 px, ao redor da linha 198): `.sidebar nav` passa de grade com colunas `1fr` para `display: flex; overflow-x: auto; scrollbar-width: none; scroll-snap-type: x proximity; overscroll-behavior-x: contain`, e `.sidebar nav a` para `flex: 0 0 72px; min-width: 72px; font-size: .6875rem` (11 px), `scroll-snap-align: center`, `white-space: nowrap; text-overflow: ellipsis` (o nome acessível é o texto do link; ellipsis só atua em en, em pt nada corta).
- Bloco de 440 px (feature 060, `@media (max-width: 440px)`, ~linha 462): é removido por inteiro. Ele define `grid-auto-columns` e fonte de 9 px com padding de 1 px e `letter-spacing`, vem depois do bloco de 720 px e venceria em 360 px. Nenhum override de tamanho de fonte, padding ou largura do link fica abaixo de 720 px além do bloco novo.
- Sinal de continuação (Grill Q4): `.sidebar nav` com `mask-image: linear-gradient(to right, transparent, #000 16px, #000 calc(100% - 16px), transparent)` apenas nas bordas que ainda têm conteúdo, controlado por duas classes (`nav--more-start`, `nav--more-end`) que um pequeno efeito em `Layouts.tsx` atualiza no evento `scroll` e no `resize` (`scrollLeft`, `scrollWidth`, `clientWidth`). Sem JavaScript de rolagem fora disso.
- Destino atual: efeito em `Layouts.tsx` que, quando `currentSection` muda, chama `scrollIntoView({ inline: 'center', block: 'nearest', behavior })` no `a[aria-current="page"]` da barra (só quando a barra é a do celular, `matchMedia('(max-width: 720px)')`); `behavior` é `auto` se `prefers-reduced-motion: reduce`, senão `smooth`.
- O menu lateral do computador (721 px ou mais) e o contrato `.application-content` (96 px de respiro embaixo) não mudam.

## Textos

Sem chave nova obrigatória: o "+N" é número com `+`, e o resto reaproveita chaves. Se o `+N` precisar de nome acessível, não precisa: o item é `aria-hidden` e o `aria-label` do dia já conta os itens.

## Testes

- Playwright em 1440 × 900: mês inteiro sem rolar da página, dia com altura de pelo menos 90 px (a constante de 330 px é conferida medindo a estrutura no navegador; se faltar, ajusta-se a constante, não o piso), nome de até dois itens e "+N", "Vem aí" ao lado (posição à direita do mês) a partir de 1100 px e embaixo em 768 px e 1099 px.
- Playwright com ponteiro fino: lápis e lixeira visíveis na janela do dia sem clique; clicar no nome mostra a descrição; lixeira, confirmar e o evento some; falha 5xx do Google na exclusão mostra o erro e mantém o evento; vários dias mostra lixeira e nota, sem lápis. Contexto de toque (`hasTouch`, ponteiro grosso): sem botões na linha, e deslizar e tocar no nome como na 057 (specs existentes, sem mudança).
- Playwright a 360 px: todos os destinos da barra alcançáveis rolando (com e sem Admin), cada um com 72 px de largura e `font-size` calculado de 11 px (conferido em 360 px, para provar que o bloco de 440 px não vence), o último visível ao fim da rolagem, o destino atual à vista ao abrir `#calendar` e `#administracao`, sem rolagem horizontal da página; teste existente `mobile-experience.spec.ts` verde.
- Unitário: `dayItems` (ordem compromissos, aniversários e feriados, contas; corte em dois e contagem do resto).
- Paridade pt/en e `no-literal-text`, contraste nos dois temas.
