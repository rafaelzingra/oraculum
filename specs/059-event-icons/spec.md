# Feature Specification: Event Icons

**Feature Branch**: `spec/059-event-icons`

**Created**: 2026-12-19

**Status**: Approved (decisões do Grill incorporadas no modo autônomo, a revisar pelo Rafael)

**Input**: Feature 059 do Product Vision: emoji por compromisso e emoji próprio por feriado.

## Contexto e Limites

Todo compromisso aparece com 📌 e todo feriado com 🎄, inclusive o Ano Novo (053). Esta feature deixa a família escolher um emoji ao criar ou editar um compromisso (formulário da janela do dia, 057) e dá a cada feriado nacional um emoji próprio (028, 029, 053, 057). Fora de escopo, como no Product Vision: escolher emoji de feriado, aniversário ou conta; imagem ou ícone próprio; cor por evento; mudar o ícone no Google Calendar.

### Decisões de Escopo (Grill)

- Grade curta e fixa de 24 emojis por tema, mais "padrão" (📌), sem teclado do aparelho (Q1).
- Cada feriado nacional da lista atual tem emoji fixo; sem emoji próprio usa 🎉 (Q2).
- O dia do mês mostra o emoji do primeiro compromisso do dia que ainda não foi feito (Q3).
- Carnaval não entra: não está na lista de feriados do app e incluí-lo mudaria quais feriados existem (Q4).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Escolher o emoji do compromisso (Priority: P1)

Como pessoa da família, quero dar a um compromisso um emoji que faça sentido.

**Independent Test**: Criar um compromisso escolhendo 💉 e reabrir; editar para outro emoji e para "padrão".

**Acceptance Scenarios**:

1. **Given** o formulário de criar ou editar compromisso, **Then** há uma grade de emojis agrupada por tema (saúde, escola, festa, viagem, dia a dia), com a opção "padrão" (📌) já marcada em compromisso novo.
2. **Given** a grade, **When** escolho um emoji e salvo, **Then** ele é guardado no evento do Google e aparece nos outros usuários após reler.
3. **Given** a edição de um compromisso com emoji, **Then** a grade abre com o emoji marcado; escolher "padrão" e salvar remove o emoji.
4. **Given** a edição de outro campo, **Then** o emoji e o "feito" (057) continuam como estavam.
5. **Given** a grade, **Then** cada opção tem alvo de 44 px, nome acessível (ex.: "Seringa") nos dois idiomas, estado marcado visível além da cor e é usável por teclado, a 360 px, nos dois temas.
6. **Given** o formulário de conta ou de aniversário, **Then** não há grade.

### User Story 2 - Ver o emoji em todo lugar (Priority: P1)

Como pessoa da família, quero reconhecer o compromisso pelo emoji.

**Acceptance Scenarios**:

1. **Given** um compromisso com emoji, **Then** ele aparece na janela do dia, nos próximos eventos, na agenda do Dashboard e no dia do mês.
2. **Given** um dia com compromissos de emojis diferentes, **Then** o dia do mês mostra o do primeiro não feito (se todos feitos, o primeiro), como um único emoji de compromisso; a janela do dia lista cada um com o seu.
3. **Given** compromisso sem emoji (inclusive os antigos e os criados no Google), **Then** mostra 📌.
4. **Given** um emoji gravado no Google fora da grade, **Then** o app o ignora e mostra 📌.
5. **Given** aniversários e contas, **Then** seguem 🎂 e 💡.

### User Story 3 - Emoji próprio por feriado (Priority: P2)

Como pessoa da família, quero que o Ano Novo não tenha árvore de Natal.

**Acceptance Scenarios**:

1. **Given** cada feriado nacional listado, **Then** mostra o emoji da tabela do [Solutions](solutions.md#emojis-dos-feriados), no dia do mês, na janela, nos próximos eventos e no Dashboard.
2. **Given** um feriado sem emoji na tabela, **Then** mostra 🎉.

### Edge Cases

- Salvar com emoji fora da grade: o servidor recusa com 400 (nunca grava texto livre no evento).
- Evento recorrente: o emoji vale só para a ocorrência editada (como a 057).
- Falha do Google ao salvar: o evento continua como estava (057).
- Marcar como feito não altera o emoji.

## Interface

- **Tela de referência**: sem mock; segue `docs/ui-guidelines.md` e o estilo da 053.
- **Estados**: padrão marcado, emoji marcado, salvando, erro de salvar (os da 057).
- **Temas e idiomas**: claro e escuro (046), pt e en (044), com os nomes dos emojis nos dois dicionários.
- **PR**: prints de celular do formulário com a grade, de um dia com compromissos de emojis diferentes e do Ano Novo, nos dois temas.

## Requirements *(mandatory)*

- **FR-001**: O compromisso tem emoji opcional, de lista fixa, compartilhado pela família e guardado em `extendedProperties.shared` do evento, sem banco próprio; contrato no [Solutions](solutions.md).
- **FR-002**: O servidor só aceita e só devolve emoji da lista fixa.
- **FR-003**: Criar e editar gravam o emoji; editar não perde o "feito".
- **FR-004**: O emoji do compromisso aparece em todos os lugares onde ele aparece.
- **FR-005**: Cada feriado tem emoji próprio fixo, definido no backend; sem emoji próprio usa o genérico.
- **FR-006**: Mensagens e nomes das opções nos dois dicionários.

## Success Criteria

- **SC-001**: Escolher um emoji exige um toque a mais no formulário da janela, sem sair dela.
- **SC-002**: O Ano Novo mostra 🎆 e nenhum feriado mostra 🎄 além do Natal.
- **SC-003**: Grade utilizável por teclado, a 360 px, nos dois temas e idiomas.
- **SC-004 (aceite real do Rafael)**: com o Google real, criar com emoji, conferir em outra conta e conferir que o Google guarda a propriedade sem mostrá-la.
