# Solutions: Feature 031 - Home Dashboard

**Feature Branch**: `spec/031-home-dashboard`

**Base**: [spec.md](spec.md) e [grill.md](grill.md) (Q1 a Q8).

## Objetivo

Tela `#dashboard` só de frontend, que lê as APIs existentes e mostra o resumo. Sem backend, migration, tabela ou endpoint novos.

## Contrato de API

Nenhum endpoint novo. O dashboard usa, sem alterá-los, os serviços do frontend que já os chamam:

| Bloco | Serviço existente | Rota | Derivação |
|---|---|---|---|
| Upcoming events, Next events | `listCalendarEvents(from, to)` | `GET /families/me/calendar/events` | `from` = hoje, `to` = hoje + 7 (exclusivo, 7 dias); contagem e primeiros 5. 404 = "Not connected", 409 = "Reconnect" |
| Items on list | `listShoppingList()` | `GET /families/me/shopping-list` | itens com `status === 'necessary'` |
| Running low | `listPantry()` | `GET /families/me/pantry` | `status` `running_low` ou `out_of_stock`; detalhe com os `out_of_stock` |
| Spent this month | `listPurchases()` + `buildInsights` | `GET /families/me/purchases` | `totalCents` e `variationPercent` do mês atual (`currentMonth()`), formatados com `formatCents` |

Erros, 401 e 403 seguem o que cada serviço já devolve; o dashboard só mostra a mensagem do serviço (Q7).

## Decisões Técnicas

### Frontend

- `DashboardPage.tsx` (página), `services/dashboard.ts` (junta as quatro leituras em paralelo e devolve um resultado por bloco, sem lançar) e estilos em `App.css`. A conversão de evento para "Today", "Tomorrow" ou data, e horário ou "All day", fica num utilitário próprio testável; datas em `America/Sao_Paulo`, como o Calendar (`calendarDates.ts` é reaproveitado onde servir).
- Evento em curso que começou antes de hoje conta como "Today" (Edge Case da spec); evento de dia inteiro usa `end` exclusivo, como no contrato da 028.
- Hash e menu: `App.tsx` e `Layouts.tsx` ganham a vista `dashboard`/`#dashboard`; hash vazio ou desconhecido e o pós-login abrem o dashboard quando há família, senão "Family" (a renderização já cai em `FamilyPage` sem família). O item "Dashboard" deixa de ser desabilitado com família.
- Os cartões e "View calendar" são links `href` para `#calendar`, `#shopping-list`, `#pantry`, `#insights` e usam a mesma navegação por hash do menu.
- Estados por bloco: carregando, valor, vazio (zero), erro com "Try again" que refaz só aquela leitura, "Not connected" e "Reconnect" (só no cartão de eventos).
- Layout: a partir do mock, cartões em grade e "Next events" abaixo; a 360 px uma coluna, alvos de 44 px, sem rolagem horizontal. Sem saudação, seletor de família, busca nem "Sugestões para hoje".

## Validação

- **Frontend (Playwright com mocks, 360 px):** US1 e US2 inteiras: quatro valores corretos; `completed` fora da contagem da lista; `running_low` + `out_of_stock` com detalhe; variação do gasto e ausência dela sem compras no mês anterior; total igual ao do Insights para as mesmas compras (SC-002); zero em tudo; calendário 404 e 409; falha de uma fonte sem esconder as outras e "Try again" refazendo só ela (SC-003); uma requisição a cada rota (shopping-list, pantry, purchases, calendar/events) e nenhuma a `/calendar` ou `/connect` (SC-005); links levam às telas; sem família abre em "Family"; sem rolagem horizontal e alvos de 44 px (SC-004).
- **Unitário:** utilitário de rótulos de data e horário (hoje, amanhã, vários dias, dia inteiro) e a derivação das contagens.
- **Regressão:** testes existentes que assumem "Family" como tela pós-login são ajustados (Grill K1).
- Sem validação real: não há integração nova.

## Alternativas

- **Endpoint de resumo no backend:** uma chamada só, mas é backend novo e duplica cálculo do Insights; descartado (Grill Q5).
- **Reaproveitar `CalendarPage` e `PantryPage` embutidos:** carrega telas inteiras para quatro números; descartado.

## Riscos Técnicos

- Quatro requisições na abertura do app: aceitável para o uso familiar, e cada uma falha sozinha.
- Grill K1 a K3.
