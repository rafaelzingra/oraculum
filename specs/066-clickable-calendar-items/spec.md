# Feature Specification: Clickable Calendar Items

**Feature Branch**: `spec/066-clickable-calendar-items`

**Created**: 2026-12-24

**Status**: Approved (decisões do Grill incorporadas no modo autônomo, a revisar pelo Rafael)

**Input**: Feature 066 do Product Vision: compromisso numa linha só, anotação da família em feriado e aniversário, ações na conta e "Vem aí" que abre a janela do dia.

## Contexto e Limites

No uso real (2026-12-23), parte do calendário parece tocável e não é: feriado e aniversário não respondem; o compromisso tocado abre uma segunda linha só para o lápis e a lixeira; e "Vem aí" não responde. Depende de 029, 030, 043, 057, 060 e 061. A anotação é a única coisa nova de dados: fica no banco do app, por família, e vale só para a data daquele ano.

Fora de escopo, como no Product Vision: renomear, mover, esconder ou apagar feriado ou aniversário; trocar o emoji deles; anotação que se repete todo ano; aviso no sino, lembrete ou histórico de anotação; mostrar a anotação no Google; anotação em conta; Dashboard clicável (065); feriados estaduais ou municipais; mudar quem pode editar ou apagar compromissos.

### Decisões de Escopo (Grill)

- Anotação com até 500 caracteres, sinal "📝" depois do nome (Q1, Q2).
- Qualquer membro da família lê e escreve a anotação (Q3).
- "Vem aí" abre a janela na própria página, sem mudar a URL (Q6).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Compromisso numa linha só (Priority: P1)

**Independent Test**: janela do dia com compromisso com e sem descrição, no toque (360 px) e com mouse (1440 px).

**Acceptance Scenarios**:

1. **Given** toque, **When** toco no compromisso ou o deslizo, **Then** lápis e lixeira aparecem na ponta da própria linha, ao lado do nome, e nenhuma linha nova se abre; a descrição, se existir, aparece embaixo do nome.
2. **Given** compromisso sem descrição, **When** o toco, **Then** a altura da linha não muda além dos botões na ponta.
3. **Given** a lixeira tocada, **Then** a confirmação aparece na mesma linha, no lugar dos dois botões, com "Apagar" e "Manter"; apagar e manter funcionam como na 043 e a mensagem de erro do Google aparece na janela.
4. **Given** mouse, **Then** lápis e lixeira continuam sempre visíveis na linha (061).
5. **Given** nome longo, **Then** ele quebra em mais linhas e os botões ficam na ponta, com alvo de 44 px.

### User Story 2 - Anotação em feriado e aniversário (Priority: P1)

**Acceptance Scenarios**:

1. **Given** um feriado ou aniversário na janela do dia, **When** toco ou clico, **Then** a linha mostra a anotação da família para aquela data (ou "Sem anotação") e um lápis na mesma linha.
2. **Given** o lápis, **When** escrevo e salvo, **Then** a anotação é gravada, a linha mostra "📝" depois do nome e outro membro da família a vê.
3. **Given** uma anotação, **When** salvo com o texto vazio (ou só espaços), **Then** ela é apagada e o "📝" some.
4. **Given** mais de 500 caracteres, **Then** o campo mostra o contador, bloqueia o excesso e o servidor recusa.
5. **Given** a anotação do Natal de 2026, **Then** ela não aparece no Natal de 2027.
6. **Given** o membro do aniversário excluído, **Then** a anotação dele some.
7. **Given** falha ao salvar, **Then** a mensagem de erro aparece na linha, o texto digitado fica e "Tentar de novo" é possível.
8. **Given** o nome, a data e o emoji, **Then** não mudam.

### User Story 3 - Conta na janela do dia (Priority: P2)

1. **Given** uma conta na janela do dia, **When** a toco, **Then** lápis e lixeira aparecem na mesma linha, com as mesmas ações, confirmação e regras da lista de contas (030); em mouse, sempre visíveis.

### User Story 4 - "Vem aí" clicável (Priority: P1)

1. **Given** uma linha de "Vem aí" (compromisso, aniversário, feriado ou conta), **When** toco ou clico, **Then** abre a janela do dia daquele item, com o item aberto e à vista, como no aviso do sino (060).
2. **Given** item de outro mês, **Then** o calendário vai para esse mês.
3. **Given** a janela fechada, **Then** o foco volta para a linha tocada; se a troca de mês a tirou da lista, o foco vai para o título da seção "Vem aí".
4. **Given** Tab e Enter, **Then** funcionam como o toque.

### Edge Cases

- Google desconectado: "Vem aí" só tem itens sem Google; compromissos não aparecem; o resto vale.
- Compromisso apagado depois da leitura: abre só o dia, sem erro (como na 060).
- Falha ao ler as anotações: as anotações vêm junto das datas especiais, então a falha é a de datas especiais que já existe (feriados e aniversários não carregam, com a mensagem de erro atual); compromissos e contas seguem normais.
- Aniversário de 29/02 em ano comum: a anotação é da data exibida.

## Interface

- **Tela de referência**: sem mock; janela do dia da 057/061, `docs/ui-guidelines.md`. Alvos de 44 px, dois temas (046) e dois idiomas (044).
- **Estados**: sem anotação, com anotação, em edição, salvando, erro; confirmação de apagar na linha; foco visível.
- **PR**: prints em 360 px e 1440 px, nos dois temas: compromisso tocado com e sem descrição; confirmação de apagar; feriado sem anotação, com anotação e em edição; conta tocada; janela aberta a partir de "Vem aí".

## Requirements *(mandatory)*

- **FR-001**: Em toque, lápis e lixeira do compromisso aparecem na própria linha, sem linha nova; só a descrição fica embaixo do nome.
- **FR-002**: A confirmação de apagar compromisso aparece na própria linha.
- **FR-003**: Feriado e aniversário mostram a anotação da data e um lápis na mesma linha; salvar vazio apaga; limite de 500 caracteres; "📝" quando existe. Contrato no [Solutions](solutions.md#contrato-de-api).
- **FR-004**: A anotação é da família e da data daquele ano, fica no banco do app e some com o membro do aniversário.
- **FR-005**: Conta na janela do dia mostra lápis e lixeira na linha, com as ações da 030.
- **FR-006**: Toda linha de "Vem aí" abre a janela do dia com o item aberto e à vista, troca de mês se preciso e devolve o foco ao fechar.
- **FR-007**: Nada do fora de escopo; nome, data e emoji de feriado e aniversário não mudam.

## Success Criteria

- **SC-001**: apagar um compromisso no celular sem linha extra: a linha tem a mesma altura antes e depois de tocar (exceto a descrição).
- **SC-002**: escrever a anotação do Natal e vê-la com outro membro em até 3 toques.
- **SC-003**: de "Vem aí" ao compromisso aberto em um toque.
- **SC-004 (aceite real do Rafael)**: no celular, com o Google conectado, tocar num compromisso e apagá-lo na própria linha; anotar o Natal.
