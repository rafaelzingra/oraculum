# Solutions: Feature 065 - Compact Dashboard Cards and Event Links

**Feature Branch**: `spec/065-compact-dashboard-cards-and-event-links`

**Inputs**: [spec.md](spec.md), [grill.md](grill.md)

## Decisão

Só frontend: `StatCard.tsx`, `AgendaItem.tsx`, `DashboardPage.tsx`, `services/agenda.ts` e `App.css`. Sem backend, migration, dependência nem endpoint novo. O destino é o formato da 060 (`#calendar?day=YYYY-MM-DD&event=<id>`), já lido por `calendarDestination` e pelo `CalendarPage`.

## Contrato de API

Nenhum endpoint muda ou nasce. A agenda do Dashboard continua com as mesmas leituras da 058.

## Cartões de resumo

- `StatCard`: dentro do `a.stat-link`, o emoji e o título ficam num `span.stat-head` (`display: flex; align-items: baseline; gap: .35rem`); o emoji continua `aria-hidden`, o título pode quebrar sem quebrar palavra no meio (`overflow-wrap: break-word`, sem `anywhere` no título). Valor e nota ficam abaixo, como hoje. O `section`, as cores e o destino não mudam.
- Regras de `App.css` que mudam:
  - `.stat-emoji` (linha 524): 1.7rem passa a cerca de 1.1rem; some a regra de 1.25rem no celular.
  - `.stat-link` (523) tem `overflow-wrap: anywhere`, que o título herda e quebra palavra no meio: `.stat-title` sobrescreve com `overflow-wrap: break-word`. `.stat-link` e `.stat-card` (522) com menos `gap` e `padding` verticais.
  - `.stat-value` (526) ganha `white-space: nowrap` e `font-size: clamp(1rem, 10cqi, 1.6rem)` (com `container-type: inline-size` em `.stat-card`, pois em 1024 px, com quatro colunas, `5vw` estourava o cartão), para "R$ 1.234,56" caber em 360 px sem quebrar nem estourar (o teste confere `scrollWidth <= clientWidth` do cartão).
  - Breakpoints (Q2): `@media (min-width: 720px)` (407, quatro colunas) passa a `min-width: 1024px`; `@media (max-width: 719px)` (412, grade 2 por 2 compacta da 058) passa a `max-width: 1023px`. As regras compactas internas dela (414 a 420) são ajustadas ao novo layout do cartão.

## Destino da linha

- `services/agenda.ts` ganha `calendarHash(item: AgendaItemData): string`: `#calendar?day=${item.day}` e, só para `kind === 'event'`, `&event=${encodeURIComponent(item.id)}`. `item.day` já é o dia efetivo (`effectiveDay`: hoje para multidia em andamento), então nada novo é calculado. Reaproveita o mesmo formato do `buildNotifications` (060); se ficar simples, os dois usam a função.
- `AgendaItem` ganha as props opcionais `href` e `onOpen(event, href)`. Com `href`, o conteúdo da linha vira `<a className="agenda-link" href={href}>` que ocupa a linha (`display: grid`, `min-height: 44px`) com emoji, título, quando e `<span className="agenda-chevron" aria-hidden="true">›</span>`. Sem `href`, a linha fica exatamente como hoje.
- Só `Today` e `NextEvents` (`DashboardPage`) passam `href={calendarHash(item)}` e `onOpen={navigate}` (o `navigate` já existente: `pushState` e `hashchange`). O outro uso, "Vem aí" em `FamilyCalendar.tsx:331`, não passa `href` e não muda (é a 066; FR-005). Ctrl, Shift e botão do meio não passam pelo `preventDefault` do `navigate`: o `onClick` ignora clique com `ctrlKey`, `shiftKey`, `metaKey` ou `button !== 0`.
- CSS: `.agenda-link` herda a cor, sem sublinhado, foco visível (`:focus-visible`), e `.agenda-chevron` com `--color-muted`. Funciona nos dois temas (046) pelos tokens.

## Testes

- Playwright com a API simulada: Dashboard com compromisso, feriado, aniversário e conta hoje e nos dois filtros; tocar abre `#calendar` com a janela do dia e, no compromisso, aberto; multidia em andamento abre em hoje; Google desconectado e a reconectar (janela só com aniversários, feriados e contas); Tab e Enter; Ctrl+clique mantém o Dashboard; voltar leva ao Dashboard.
- Playwright de layout: altura de cada cartão menor ou igual ao limite em px gravado na T001 (medido antes da mudança), em 360 e 1440 px; "Vem aí" no calendário sem link nem "›" (FR-005); sem palavra quebrada no meio e sem rolagem horizontal em 360, 768, 1024 e 1440 px, pt e en, nos dois temas; alvo da linha com pelo menos 44 px.
- Unitários: `calendarHash` (compromisso com id codificado, demais só o dia) e ajuste dos specs da 031 e 058 afetados.
