# Feature Specification: Home Dashboard

**Feature Branch**: `spec/031-home-dashboard`

**Created**: 2026-12-14

**Status**: Approved (decisões do Grill incorporadas no modo autônomo, a revisar pelo Rafael)

**Input**: Feature 031 do Product Vision: tela inicial com próximos compromissos, itens na lista, produtos acabando e gasto do mês, derivados das features existentes.

## Contexto e Limites

Hoje o app abre em "Family" e a família precisa visitar quatro telas para saber como está o dia. O dashboard só resume: cada número vem de uma feature já existente (Calendar 028, lista de compras 025, despensa 026, compras 020) e leva a ela. Não há backend, tabela nem endpoint novos. Fora de escopo, como no Product Vision: personalização do dashboard e widgets sem feature de origem.

### Decisões de Escopo (Grill)

- **Tela inicial** (Q1): o dashboard é a primeira tela de quem tem família.
- **Quatro cartões e o bloco "Next events"** (Q2 a Q5); o painel "Sugestões para hoje" do mock fica de fora (Q6).
- **Cada bloco carrega e falha sozinho** (Q7); cartões levam à tela de origem (Q8).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Ver o resumo da família (Priority: P1)

Como usuário da família, quero abrir o app e ver o resumo do momento, para saber o que precisa de atenção sem entrar em cada tela.

**Independent Test**: Com respostas simuladas das quatro fontes, abrir o app logado e ver os quatro cartões com os valores esperados.

**Acceptance Scenarios**:

1. **Given** usuário com família, **When** entra no app (ou abre "Dashboard"), **Then** vê o título "Dashboard" e quatro cartões: "Upcoming events", "Items on list", "Running low" e "Spent this month".
2. **Given** eventos nos próximos 7 dias, **Then** "Upcoming events" mostra a quantidade e o bloco "Next events" lista até 5, em ordem, com "Today", "Tomorrow" ou a data, e o horário ou "All day".
3. **Given** itens da lista com status "necessary", **Then** "Items on list" mostra quantos faltam comprar (itens "completed" não contam).
4. **Given** produtos da despensa "running_low" ou "out_of_stock", **Then** "Running low" mostra o total, com "N out of stock" quando houver sem estoque.
5. **Given** compras no mês atual, **Then** "Spent this month" mostra o total do mês e, se houver compras no mês anterior, a variação em % contra ele (mesma regra e mesmo cálculo da tela Insights).
6. **Given** usuário sem família, **Then** o app abre em "Family" como hoje e "Dashboard" fica desabilitado no menu.

### User Story 2 - Ir para a tela de origem (Priority: P2)

**Acceptance Scenarios**:

1. **Given** o dashboard, **When** toca em um cartão ou em "View calendar", **Then** vai para Calendar, Shopping, Pantry ou Insights, respectivamente (por hash, como o resto do app).

### Edge Cases

- **Calendário sem conexão** (404) ou **reconectar** (409): o cartão mostra "Not connected" ou "Reconnect" com link para Calendar; não é erro.
- **Uma fonte falha**: só o seu cartão mostra "Could not load" com "Try again"; os outros seguem normais.
- **Zero**: "0 events", "0 items", "0 products" e "R$ 0,00" (sem variação); o bloco "Next events" diz "No events in the next 7 days."
- Evento de vários dias aparece como "hoje" enquanto estiver em curso (começou antes de hoje).

## Interface

- **Tela de referência**: `docs/ui/mocks/dashboard.png` (quatro cartões em linha, bloco "Hoje na família" abaixo). Segue `docs/ui-guidelines.md`; textos em inglês.
- **Ações principais**: tocar em cartão, "View calendar", "Try again".
- **Estados**: carregando (por cartão), vazio, erro, não conectado, reconectar.
- **Celular** (021): a partir de 360 px, cartões em uma coluna (ou duas, se couberem com alvos de 44 px), bloco "Next events" abaixo, sem rolagem horizontal.
- **Menu**: o item "Dashboard", hoje desabilitado, passa a levar a `#dashboard`.
- Do mock não entram: saudação personalizada, seletor de família, busca, notificações e "Sugestões para hoje".

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O dashboard DEVE ser a tela inicial de quem tem família, e o item "Dashboard" do menu DEVE levar a ele.
- **FR-002**: Todo número DEVE ser derivado das APIs existentes, sem persistir nada nem criar endpoint (contrato em [solutions.md](solutions.md)).
- **FR-003**: O cálculo do gasto do mês DEVE reutilizar o da tela Insights, para os dois mostrarem o mesmo valor.
- **FR-004**: Cada bloco DEVE carregar e falhar de forma independente, sem impedir os demais.
- **FR-005**: O dashboard NÃO DEVE ter personalização, widgets sem feature de origem, ações de escrita nem sugestões.

### Key Entities

Nenhuma nova. O dashboard lê eventos (Calendar), itens da lista, itens da despensa e compras.

## Success Criteria *(mandatory)*

- **SC-001**: Em um toque (abrir o app), o usuário vê os quatro valores, sem navegar (teste Playwright com mocks).
- **SC-002**: O total do mês do dashboard é igual ao do Insights para as mesmas compras (teste).
- **SC-003**: A falha de uma fonte não esconde as outras três (teste Playwright).
- **SC-004**: O fluxo roda a 360 px, sem rolagem horizontal e com alvos de 44 px.
- **SC-005**: Abrir o dashboard faz exatamente uma requisição a cada uma das quatro rotas de origem (shopping-list, pantry, purchases, calendar/events) e nenhuma a outra rota do Calendar (`/calendar`, `/connect`).

## Assumptions

- As Features 020, 025, 026, 028 e 021 estão em `develop`.
- A API de compras devolve todas as compras da família (como o Insights já usa); o volume familiar cabe nisso.
