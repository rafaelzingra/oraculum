# Feature Specification: Notification Read and Event Details

**Feature Branch**: `spec/060-notification-read-and-event-details`

**Created**: 2026-12-19

**Status**: Approved (decisões do Grill incorporadas no modo autônomo, a revisar pelo Rafael)

**Input**: Feature 060 do Product Vision: avisos do sino que ficam lidos de verdade e que mostram a data e abrem a janela do dia.

## Contexto e Limites

Dois relatos sobre o sino (047). (1) Tocar num aviso deveria marcá-lo como lido (cenário 3 da 047), mas em produção ele segue não lido. O Playwright da 047 simula a API de leituras (`page.route`) e nunca exercitou gravar e reler de verdade. (2) O aviso de compromisso diz só o título e os dias que faltam, e ao tocar a pessoa cai no calendário sem saber o dia. A parte do lido é correção da 047, não comportamento novo. Depende de 047, 049 e 057 (janela do dia).

Fora de escopo, como no Product Vision: mudar quais avisos existem, o visual do lido ou o tempo que um aviso fica na lista; abrir o formulário de edição direto pelo aviso.

### Decisões de Escopo (Grill)

- Causa do "não fica lido": reproduzir com o backend real primeiro e registrar a causa em [Solutions](solutions.md#causa-do-não-lido); a correção só entra depois (Q1).
- Tocar num aviso espera a resposta da gravação antes de fechar o painel e navegar; falha mantém o painel aberto com a mensagem (Q2).
- Aviso de compromisso, aniversário, feriado e conta abre a janela da 057 no dia; o compromisso do aviso vem aberto (Q3, Q4). Sem calendário conectado, a janela abre sem compromissos (Q8).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Aviso lido de verdade (Priority: P1)

Como pessoa da família, quero que o aviso que toquei fique lido e continue lido.

**Independent Test**: com o backend real, tocar num aviso, reabrir o sino, recarregar e entrar em outro navegador com a mesma conta.

**Acceptance Scenarios**:

1. **Given** um aviso não lido, **When** toco nele, **Then** o ponto, o negrito e uma unidade do selo somem na hora.
2. **Given** o aviso lido, **When** reabro o sino, recarrego o app ou entro em outro aparelho da mesma pessoa, **Then** continua lido (leitura gravada no servidor, em produção).
3. **Given** a gravação falhar, **When** toco no aviso, **Then** o painel continua aberto, o aviso volta a não lido e a mensagem de erro fica visível; não navega.
4. **Given** avisos não lidos, **When** uso "Marcar todos como lidos", **Then** funciona como hoje.

### User Story 2 - Data e horário no aviso (Priority: P1)

Como pessoa da família, quero ver no aviso quando é, sem abrir o calendário.

**Acceptance Scenarios**:

1. **Given** aviso de compromisso, aniversário, feriado ou conta, **Then** ele mostra o título, o texto relativo de hoje ("amanhã", "em 7 dias") e a data por extenso curto, por exemplo "sáb, 20/12 às 10:00"; sem horário (dia inteiro, aniversário, feriado, conta) só a data.
2. **Given** pt e en (044), **Then** a data e o "às"/"at" seguem o idioma.
3. **Given** avisos da lista e da despensa, **Then** ficam como estão.

### User Story 3 - Aviso abre a janela do dia (Priority: P1)

Como pessoa da família, quero tocar no aviso e ver o compromisso com a descrição.

**Acceptance Scenarios**:

1. **Given** aviso de compromisso, aniversário, feriado ou conta, **When** toco, **Then** abre o calendário no mês do aviso com a janela da 057 por cima, já no dia (calendário não conectado: cenário 6).
2. **Given** aviso de compromisso, **Then** o compromisso do aviso vem aberto (descrição e ações visíveis) mesmo que o dia tenha vários.
3. **Given** a janela aberta pelo aviso, **When** fecho, **Then** o calendário fica no dia; recarregar ou voltar não reabre a janela.
4. **Given** aviso da lista ou da despensa, **Then** segue para as telas de hoje, sem janela.
5. **Given** o compromisso já apagado ou feito, **Then** a janela abre no dia sem erro e nada vem aberto: o apagado não aparece e o feito continua listado, fechado.
6. **Given** o calendário não conectado ou a reconectar, **When** toco num aviso de aniversário, feriado ou conta, **Then** a janela do dia abre com aniversários, feriados e contas, sem compromissos, com o painel de conectar ou reconectar atrás.

### Edge Cases

- Compromisso de vários dias: o aviso usa o primeiro dia da janela de avisos e mostra a data desse dia, com o horário de início só quando esse é o dia em que o compromisso começa (dia inteiro nunca tem horário).
- Tocar com Ctrl, Shift ou botão do meio (também marca e só fecha o painel após gravar): abre a nova aba no destino, como hoje, e ainda marca como lido.
- Calendário não conectado ou a reconectar: só os avisos de compromisso somem (047); os de aniversário, feriado e conta continuam (cenário 6 da US3). Um link antigo de compromisso abre a mesma janela, sem o item.

## Interface

- **Tela de referência**: sem mock; mesma tela da 047 e janela do dia da 057, `docs/ui-guidelines.md`.
- **Aviso**: título, segunda linha menor com a data (e horário); 44 px, 360 px sem rolagem horizontal, dois temas.
- **Estados**: gravando (aviso já aparece lido), erro de gravação visível no painel aberto.
- **PR**: prints de celular do sino com as datas e da janela aberta pelo aviso.

## Requirements *(mandatory)*

- **FR-001**: Tocar num aviso grava a leitura e o aviso permanece lido ao reabrir, recarregar e em outro aparelho.
- **FR-002**: Falha na gravação mantém o painel aberto, desfaz o lido e mostra a mensagem.
- **FR-003**: Avisos de compromisso, aniversário, feriado e conta mostram data e, quando há, horário.
- **FR-004**: Esses avisos abrem a janela do dia da 057; contrato do destino no [Solutions](solutions.md#destino-do-aviso).
- **FR-005**: De preferência, teste que falha antes da correção, sem simular a API de leituras; se a causa não reproduzir localmente, vale o caminho alternativo do [Solutions](solutions.md#causa-do-não-lido).

## Success Criteria

- **SC-001**: com o backend real, tocar, reabrir, recarregar e trocar de navegador mantém o aviso lido.
- **SC-002**: da data no aviso à descrição do compromisso em um toque, sem procurar o dia.
- **SC-003 (aceite real do Rafael)**: em produção, tocar num aviso e conferir lido após recarregar e no celular da esposa.
