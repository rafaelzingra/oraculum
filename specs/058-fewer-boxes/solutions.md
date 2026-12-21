# Solutions: Feature 058 - Fewer Boxes

**Feature Branch**: `spec/058-fewer-boxes`

**Inputs**: [spec.md](spec.md), [grill.md](grill.md)

## Decisão

Só frontend: CSS, `ShoppingList.tsx`, `DashboardPage.tsx` e `services/dashboard.ts`. Sem backend, migration, dependência ou mudança de contrato.

## Contrato de API

Nenhum endpoint muda. A agenda do Dashboard reusa as leituras atuais de compromissos, datas especiais e contas, com `start` = hoje (data do aparelho, `dayKey`) e `end` exclusivo = hoje+31, dentro do limite de 42 dias do `CalendarController`.

## Avisos

Só CSS em `.message`: sem padding de cartão, borda, raio e fundo; fonte menor que a do conteúdo (cerca de .8rem); bolinha em `::before` com `currentColor` (não é lida). Cores pelos tokens: `--color-muted` (info), `--color-success-ink`, `--color-warning-ink`, `--color-error-ink`. Avisos seguidos (`.message + .message`) ficam próximos. O componente `Message` e os que o usam não mudam; textos fora dele (sino, cartões, `EmptyState`) também não.

## Lista de compras

- Linha: `<li>` próprio (sem as classes de cartão de `ListItem`), com separador fino; botão com o nome (abre o menu, `aria-expanded` e `aria-controls`) e, à direita, `input type="checkbox"` dentro de um `label` de 44 px, com os textos acessíveis atuais (`shopping.complete_aria`, `shopping.mark_necessary_aria`). Comprado: marcado e nome riscado, em qualquer largura.
- Menu: os dois botões atuais (fixar e remover), com um `openMenuId` como hoje; some o botão "Mais". Gesto como em `CalendarEventItem`: só `pointerType === 'touch'`, limiar horizontal, `touch-action: pan-y`, e o clique que segue o gesto é ignorado.
- `ProductThumb`, categoria, unidade, título do grupo e selo saem da linha; as opções do `select` ficam só com o nome.
- Sugestões: mesma linha, com os botões pequenos "Manter" e "Remover" (textos atuais, alvo de 44 px); `.suggestions` perde caixa e fundo, mantendo título e subtítulo.

## Grade do resumo

CSS em `.dashboard-cards` abaixo de 720 px: duas colunas, menos `gap` e padding, emoji e valor menores, textos com quebra. A ordem atual dos cartões já dá as linhas pedidas. Desktop não muda.

## Hoje e próximos eventos

- `buildAgenda(events, dates, bills, today)` (substitui `buildToday`) devolve `{ today, soon, later }` em `agendaOrder`: compromissos pelo `effectiveDay` (uma vez cada, feitos incluídos, como hoje); datas especiais pela data; contas só pela `nextBillDay`. `soon` = hoje+1 a hoje+3; `later` = hoje+4 a hoje+30.
- `loadAgenda(now)` (substitui `loadToday`) faz uma leitura para as duas seções e devolve os três grupos, `calendar: 'ok' | 'notConnected' | 'reconnect'` e `calendarError?`. O bloco só é `error` se as três leituras falharem (regra da 031).
- `loadEvents` e `summarizeEvents` ficam só com a contagem do cartão; `next`, `NextEvent` e `NEXT_EVENTS_LIMIT` saem.
- "Hoje": painel renderizado só com `today` não vazio; sem estado de carregando ou erro próprio (ficam em "Próximos eventos"). Título `dashboard.today_title` = "Hoje" / "Today".
- "Próximos eventos": chips como `button` com `aria-pressed` num grupo com nome; lista em `PagedList` com `resetKey` = período; mantém "Ver calendário"; avisos de não conectado, reconectar (textos atuais) e erro acima da lista.
- Linhas: `AgendaItem` com o visual de `.calendar-upcoming-list`; `whenLabel` passa a ser opcional (em "Hoje" mostra só o horário).
- Textos novos, pt e en: `dashboard.period_label`, `dashboard.period_soon`, `dashboard.period_later`, `dashboard.empty_soon`, `dashboard.empty_later`. Saem `dashboard.today_empty` e `dashboard.no_events`.

## Alternativas

- **Prop de variante no `Message`** (descartada: a regra vale para todos).
- **Biblioteca de gestos ou de menu** (descartada: o padrão da 057 basta).
- **Duas cargas, uma por seção** (descartada: repetiria leituras e permitiria duplicação).

## Riscos Técnicos

- Gesto conflitar com a rolagem: `touch-action: pan-y` e limiar, como na 057.
- Cartão a meia largura com valor em reais grande: fonte menor e quebra, testado a 360 px.
