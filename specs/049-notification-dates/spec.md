# Feature Specification: Notification Dates

**Feature Branch**: `spec/049-notification-dates`

**Created**: 2026-12-16

**Status**: Approved (decisões do Grill incorporadas no modo autônomo, a revisar pelo Rafael)

**Input**: Feature 049 do Product Vision: os avisos do sino (047) mostram a data do fato, a ordem da lista faz sentido e o sino se atualiza sozinho.

## Contexto e Limites

Na 047 o aviso de compromisso, aniversário, feriado e conta recebe como referência o dia do fato menos 7 dias. Um compromisso de hoje aparece como "há 7 dias" e vai para o fim da lista; despensa e sugestão são sempre "hoje". O sino também só relê os dados ao abrir o app, ao voltar à aba e ao abrir o painel. Fora de escopo, como no Product Vision: push, e-mail, tempo real (WebSocket/SSE), novos tipos de aviso, escolher tipos de aviso. Não muda backend, banco, janela de 7 dias, chaves dos avisos nem "lido".

### Decisões de Escopo (Grill)

- **Data do aviso** é a do fato: dia do compromisso, aniversário, feriado ou vencimento; para item da lista, quando foi adicionado (Q1).
- **Ordem** por proximidade de hoje, em dias, para cima e para baixo; sem data conta como hoje (Q2).
- **Releitura** a cada 5 minutos com a aba visível (Q3).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Data do fato em cada aviso (Priority: P1)

Como pessoa da família, quero ver para quando é cada aviso, e não uma data inventada.

**Independent Test**: Com respostas simuladas e relógio fixo, abrir a lista a 360 px e conferir data e ordem.

**Acceptance Scenarios**:

1. **Given** compromisso, aniversário, feriado ou conta de hoje, **Then** o aviso mostra "hoje"; de amanhã, "amanhã"; do dia 3 em diante, "em N dias".
2. **Given** compromisso de vários dias em curso, **Then** um aviso com "hoje".
3. **Given** item adicionado por outro membro, **Then** o aviso mostra "hoje", "ontem" ou "há N dias" (regra da 047).
4. **Given** aviso de estoque baixo ou sugestão, **Then** o aviso não mostra data.
5. **Given** o texto do aviso, **Then** o dia aparece uma só vez, no rótulo de data, nos dois idiomas (044).

### User Story 2 - Ordem coerente (Priority: P1)

Como pessoa da família, quero ver primeiro o que é de hoje e o que está mais perto.

**Acceptance Scenarios**:

1. **Given** um compromisso de hoje e uma conta daqui a 5 dias, **Then** o de hoje vem antes.
2. **Given** avisos de compromisso e conta em dias diferentes, **Then** o mais próximo vem primeiro.
3. **Given** avisos de estoque baixo e sugestão (sem data) e avisos de hoje, **Then** todos contam como hoje e se ordenam por tipo (Solutions, Ordem).
4. **Given** um item adicionado ontem e um compromisso de amanhã (mesma distância), **Then** o desempate segue o tipo.

### User Story 3 - Sino que se atualiza (Priority: P2)

Como pessoa da família, quero que o número do sino mude sem eu recarregar a página.

**Acceptance Scenarios**:

1. **Given** o app aberto e a aba visível, **When** passam 5 minutos, **Then** o sino relê os dados e o número e a lista refletem o que mudou.
2. **Given** a aba oculta, **Then** não há leitura periódica; ao voltar à aba, o sino relê na hora (como na 047).
3. **Given** a releitura periódica, **Then** a lista aberta não pisca para "carregando" nem perde o que a pessoa fez.
4. **Given** avisos já lidos, **Then** continuam lidos (as chaves não mudam).

### Edge Cases

- Virada do dia com o app aberto: a releitura de 5 minutos recalcula "hoje" e as janelas.
- Releitura periódica que falha: mantém os avisos já exibidos, sem mensagem.
- Sem família: só as leituras da pessoa, como na 047.

## Interface

- **Tela de referência**: sem mock; segue `docs/ui-guidelines.md`; a lista da 047 só troca o rótulo de data e a ordem.
- **Celular** (021): 360 px sem rolagem horizontal nos dois idiomas.
- **PR**: print de celular da lista aberta com avisos de hoje e de dias seguintes.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Cada aviso de compromisso, aniversário, feriado e conta DEVE mostrar o dia do fato como "hoje", "amanhã" ou "em N dias"; o de item da lista, "hoje", "ontem" ou "há N dias"; estoque baixo e sugestão NÃO mostram data.
- **FR-002**: A lista DEVE ordenar por distância em dias de hoje, e um aviso de hoje NUNCA DEVE ficar abaixo de um de outro dia.
- **FR-003**: O sino DEVE reler os dados a cada 5 minutos enquanto a aba estiver visível, além de ao abrir o app, ao voltar à aba e ao abrir o painel.
- **FR-004**: Chaves de aviso e "lido" NÃO DEVEM mudar.
- **FR-005**: NÃO DEVE haver push, e-mail, tempo real, tipo novo de aviso nem filtro por tipo.

### Key Entities

Nenhuma nova. O aviso derivado troca o instante `at` e o rótulo `ago` por dia de referência e rótulo de data (Solutions).

## Success Criteria *(mandatory)*

- **SC-001**: Testes de unidade confirmam rótulos, distância e ordem, inclusive evento de hoje acima de conta daqui a 5 dias.
- **SC-002**: Teste Playwright com `page.clock` e respostas mockadas confirma a releitura aos 5 minutos, a pausa com aba oculta e a ausência de "carregando" na releitura.
- **SC-003**: Playwright confirma a lista com avisos de hoje e de dias seguintes a 360 px, nos dois idiomas.

## Assumptions

- A 047 está concluída: `services/notifications.ts`, `useNotifications.ts` e `NotificationBell.tsx` existem.
- Nenhuma mudança de backend, API ou migration.
