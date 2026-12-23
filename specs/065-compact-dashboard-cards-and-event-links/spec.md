# Feature Specification: Compact Dashboard Cards and Event Links

**Feature Branch**: `spec/065-compact-dashboard-cards-and-event-links`

**Created**: 2026-12-23

**Status**: Approved (decisões do Grill incorporadas no modo autônomo, a revisar pelo Rafael)

**Input**: Feature 065 do Product Vision: cartões de resumo mais baixos, com o emoji ao lado do título, e linhas de "Hoje" e "Próximos eventos" que abrem a janela do dia no calendário.

## Contexto e Limites

No uso real (2026-12-23), o Dashboard (031, 058) agradou, mas o emoji dos quatro cartões ocupa uma linha só dele, e os itens de "Hoje" e "Próximos eventos" são só texto. O calendário já entende `#calendar?day=...&event=...` desde a 060, então não há API, banco nem calendário novo. Depende de 053, 057, 058 e 060.

Fora de escopo, como no Product Vision: mudar o que os cartões mostram, suas cores, ordem ou destino; editar, apagar ou marcar como feito no Dashboard; mudar filtros de período ou "Ver calendário"; a lista "Vem aí" (066).

### Decisões de Escopo (Grill)

- Emoji e título na mesma linha, emoji menor; número e nota embaixo (Q1).
- A grade fica 2 por 2 até 1024 px; quatro lado a lado só a partir daí (Q2).
- A linha inteira é um link para o destino da 060; sinal "›" na ponta (Q3, Q4).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Cartões de resumo mais baixos (Priority: P1)

Como pessoa da família, quero ver os quatro cartões menores, para sobrar tela para os eventos.

**Independent Test**: abrir o Dashboard em 360, 768 e 1440 px, nos dois temas e idiomas.

**Acceptance Scenarios**:

1. **Given** o Dashboard, **Then** cada cartão mostra o emoji e o título na mesma linha (emoji à esquerda), e abaixo o número e a linha curta; o emoji é menor que o de hoje.
2. **Given** 360 px e 1440 px, **Then** a altura de cada cartão é no máximo o limite em px definido na T001, a partir da medida do cartão atual (SC-001).
3. **Given** qualquer largura (360, 768, 1024, 1440), pt e en, **Then** nenhuma palavra ou valor quebra no meio, e a página não rola para os lados.
4. **Given** carregando ou erro de um cartão, **Then** o status e o "Tentar de novo" continuam como hoje, abaixo.
5. **Given** o cartão como um todo, **Then** o link continua levando ao mesmo destino de hoje e com alvo de 44 px.

### User Story 2 - Evento do Dashboard abre o calendário (Priority: P1)

Como pessoa da família, quero tocar no Natal e ver o dia dele no calendário.

**Acceptance Scenarios**:

1. **Given** uma linha de "Hoje" ou de "Próximos eventos" (os dois filtros), **When** toco ou clico nela, **Then** abre o calendário no mês do item com a janela do dia (057) por cima, como no aviso do sino (060).
2. **Given** um compromisso, **Then** o destino leva o dia e o identificador, e o compromisso vem aberto na janela; aniversário, feriado e conta levam só o dia.
3. **Given** um compromisso em andamento desde antes (multidia), **Then** abre no dia de hoje.
4. **Given** o Google Calendar desconectado ou a reconectar, **Then** vale o comportamento da 060 (janela do dia com aniversários, feriados e contas, painel de conectar atrás). Compromissos não aparecem no Dashboard nesse caso.
5. **Given** a linha, **Then** ela mostra um "›" discreto na ponta, o alvo de toque inteiro tem pelo menos 44 px e funciona por teclado (Tab e Enter).
6. **Given** a janela aberta a partir do Dashboard, **When** fecho, **Then** fica no calendário no dia; voltar leva ao Dashboard.

### Edge Cases

- Ctrl, Shift ou botão do meio numa linha abrem a nova aba no destino (é um link real com `href`).
- O texto do item é o mesmo de hoje; o `›` é decorativo (`aria-hidden`) e o nome acessível do link é o texto da linha.
- Título longo quebra em mais linhas, e o "›" fica na ponta.

## Interface

- **Tela de referência**: sem mock; Dashboard da 031 e 058, `docs/ui-guidelines.md`.
- **Estados**: carregando, erro e vazio dos cartões e das seções como hoje; foco visível nas linhas.
- **PR**: prints de antes e depois do Dashboard em 360, 768 e 1440 px, nos dois temas, e da janela do dia aberta a partir do Natal.

## Requirements *(mandatory)*

- **FR-001**: Cada cartão de resumo mostra emoji (menor) e título na mesma linha, com o valor e a nota embaixo.
- **FR-002**: Os cartões ficam mais baixos que hoje em 360 e 1440 px, com altura máxima em px fixada na T001 (medida antes da mudança), e sem quebra no meio de palavra ou valor em 360, 768, 1024 e 1440 px; a grade é 2 por 2 abaixo de 1024 px.
- **FR-003**: Cada linha de "Hoje" e de "Próximos eventos" é um link para o destino do calendário; contrato no [Solutions](solutions.md#destino-da-linha).
- **FR-004**: A linha mostra o "›", tem alvo de 44 px, funciona por teclado e vale nos dois temas e idiomas.
- **FR-005**: Nada muda no que os cartões mostram, nos filtros, em "Ver calendário" nem no calendário.

## Success Criteria

- **SC-001**: em 360 px e 1440 px, cada cartão fica dentro do limite máximo em px da T001, abaixo da altura medida antes da feature.
- **SC-002**: do Dashboard à janela do dia do Natal em um toque.
- **SC-003 (aceite real do Rafael)**: no celular e no computador, tocar num compromisso do Dashboard e ver o compromisso aberto na janela do dia.
