# Solutions: Feature 065 - Compact Dashboard Cards and Event Links

**Feature Branch**: `spec/065-compact-dashboard-cards-and-event-links`

**Inputs**: [spec.md](spec.md), [grill.md](grill.md)

## Decisão

Só frontend: `StatCard.tsx`, `AgendaItem.tsx`, `DashboardPage.tsx`, `services/agenda.ts` e `App.css`. Sem backend, migration, dependência nem endpoint novo. O destino é o formato da 060 (`#calendar?day=YYYY-MM-DD&event=<id>`), já lido por `calendarDestination` e pelo `CalendarPage`.

## Contrato de API

Nenhum endpoint muda ou nasce. A agenda do Dashboard continua com as mesmas leituras da 058.

## Cartões de resumo

- `StatCard`: dentro do `a.stat-link`, o emoji e o título ficam num `span.stat-head` (`display: flex; align-items: baseline; gap: .35rem`); o emoji continua `aria-hidden`, o título pode quebrar sem quebrar palavra no meio (`overflow-wrap: break-word`, sem `anywhere` no título). Valor e nota ficam abaixo, como hoje. O `section`, as cores e o destino não mudam.
- CSS: `.stat-emoji` cerca de 1.1rem (antes 1.7rem; 1.25rem no celular), `.stat-link` e `.stat-card` com menos `gap` e `padding` verticais; o cartão perde a linha própria do emoji.
- Grade (Q2): `.dashboard-cards` fica `repeat(2, minmax(0, 1fr))` abaixo de 1024 px e `repeat(4, ...)` a partir de 1024 px. As regras compactas de 058 (`max-width: 719px`) passam a valer abaixo de 1024 px quando necessárias para o valor não estourar; o conteúdo do cartão usa `overflow-wrap: break-word` para valores como "R$ 1.234,56" que não podem quebrar no meio (`white-space: nowrap` no `.stat-value`, com fonte que cabe em 360 px).

## Destino da linha

- `services/agenda.ts` ganha `calendarHash(item: AgendaItemData): string`: `#calendar?day=${item.day}` e, só para `kind === 'event'`, `&event=${encodeURIComponent(item.id)}`. `item.day` já é o dia efetivo (`effectiveDay`: hoje para multidia em andamento), então nada novo é calculado. Reaproveita o mesmo formato do `buildNotifications` (060); se ficar simples, os dois usam a função.
- `AgendaItem` ganha a prop opcional `href` e `onOpen(event, href)`. Com `href`, o conteúdo da linha vira `<a className="agenda-link" href={href}>` que ocupa a linha (`display: grid`, `min-height: 44px`) com emoji, título, quando e `<span className="agenda-chevron" aria-hidden="true">›</span>`. Sem `href`, a linha fica como hoje (o componente é usado em outro lugar? se não, `href` fica obrigatório).
- `DashboardPage`: `Today` e `NextEvents` passam `href={calendarHash(item)}` e `onOpen={navigate}` (o `navigate` já existente: `pushState` e `hashchange`). Ctrl, Shift e botão do meio não passam pelo `preventDefault` do `navigate` quando o navegador abre nova aba: o `onClick` ignora clique com `ctrlKey`, `shiftKey`, `metaKey` ou `button !== 0`.
- CSS: `.agenda-link` herda a cor, sem sublinhado, foco visível (`:focus-visible`), e `.agenda-chevron` com `--color-muted`. Funciona nos dois temas (046) pelos tokens.

## Testes

- Playwright com a API simulada: Dashboard com compromisso, feriado, aniversário e conta hoje e nos dois filtros; tocar abre `#calendar` com a janela do dia e, no compromisso, aberto; multidia em andamento abre em hoje; Google desconectado e a reconectar (janela só com aniversários, feriados e contas); Tab e Enter; Ctrl+clique mantém o Dashboard; voltar leva ao Dashboard.
- Playwright de layout: cartões mais baixos que o valor de referência em 360 e 1440 px; sem palavra quebrada no meio e sem rolagem horizontal em 360, 768, 1024 e 1440 px, pt e en, nos dois temas; alvo da linha com pelo menos 44 px.
- Unitários: `calendarHash` (compromisso com id codificado, demais só o dia) e ajuste dos specs da 031 e 058 afetados.
