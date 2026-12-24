# Feature Specification: Calendar Day Window

**Feature Branch**: `spec/057-calendar-day-window`

**Created**: 2026-12-19

**Status**: Approved (decisões do Grill incorporadas no modo autônomo, a revisar pelo Rafael)

**Input**: Feature 057 do Product Vision: janela do dia no calendário, com editar, marcar como feito e menos cards na página.

## Contexto e Limites

Criar evento hoje exige tocar no dia, descer até o card do dia, tocar em "Adicionar evento" e descer de novo até o formulário. O app também não edita nem marca compromisso como feito, e a página tem cards demais. Esta feature troca o card do dia e o formulário solto por uma janela por cima da tela, acrescenta editar e "feito" aos compromissos e enxuga a página (028, 029, 030, 043, 045, 048, 053). Fora de escopo, como no Product Vision: editar ou marcar como feito aniversário, feriado ou conta; mudar o que já existe em contas além de entrarem na lista do dia; novos campos no evento; evento recorrente; visão de semana ou agenda; mudar a conexão com o Google além de trocar o card pela nota de rodapé.

### Decisões de Escopo (Grill)

- Compromisso feito sai do sino (047) e dos próximos eventos, e fica riscado na janela (Q1).
- Editar uma ocorrência recorrente muda só ela; qualquer usuário da família edita e marca (Q2, Q3).
- Descrição aparece inteira; celular em folha de baixo que cresce para o formulário (Q4, Q5).
- Evento de vários dias não edita pelo app (Q6).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Ver o dia na janela (Priority: P1)

Como pessoa da família, quero tocar num dia e ver tudo o que há nele, um item por linha.

**Independent Test**: Tocar em dias com vários itens, só com feriado e vazio.

**Acceptance Scenarios**:

1. **Given** a página do calendário, **When** toco num dia do mês, **Then** abre uma janela com o dia por extenso e uma linha por item, em letra menor que os títulos: compromissos com caixinha, horário (ou "dia inteiro") e nome; aniversários, feriados e contas sem caixinha.
2. **Given** um compromisso na lista, **When** toco ou clico nele, **Then** abre a descrição inteira e as ações lápis e lixeira; sem descrição, só as ações.
3. **Given** uma tela de toque, **When** deslizo o compromisso para o lado, **Then** as mesmas duas ações aparecem; com mouse não há deslizar.
4. **Given** um dia vazio, **Then** a janela mostra a mensagem de dia sem eventos e os botões de adicionar.
5. **Given** a janela aberta, **When** uso o X, o Esc, toco fora ou volto no celular, **Then** ela fecha e o foco volta ao dia tocado; o foco fica preso na janela enquanto aberta.
6. **Given** os dois temas e idiomas, **Then** a janela é legível a 360 px, sem rolagem horizontal, com alvos de 44 px.

### User Story 2 - Marcar como feito (Priority: P1)

Como pessoa da família, quero marcar um compromisso como feito, para todos verem.

**Acceptance Scenarios**:

1. **Given** um compromisso, **When** marco a caixinha, **Then** ele fica riscado e continua na lista; desmarcar volta ao normal.
2. **Given** outro usuário da família, **Then** ele vê o mesmo estado (guardado no evento do Google, `extendedProperties.shared`).
3. **Given** um compromisso feito, **Then** ele não aparece nos próximos eventos nem nos avisos do sino.
4. **Given** o Google recusar, **Then** a caixinha volta ao valor anterior e uma mensagem clara aparece.

### User Story 3 - Adicionar e editar na janela (Priority: P1)

Como pessoa da família, quero criar e corrigir compromissos sem sair da janela.

**Acceptance Scenarios**:

1. **Given** a lista do dia, **When** toco em "Adicionar evento", **Then** o formulário abre na própria janela, que aumenta, com título, data (já com o dia), dia inteiro, início, fim e descrição.
2. **Given** "Adicionar conta", **Then** o formulário de conta (030) abre do mesmo jeito, com o dia preenchido.
3. **Given** o lápis, **Then** o mesmo formulário abre preenchido; salvar grava no Google (`events.patch`) para a família toda e a janela volta à lista do dia atualizada, sem recarregar o mês.
4. **Given** a data mudou ao editar, **Then** o evento passa para o novo dia e some do dia atual.
5. **Given** o Google recusar a edição, **Then** o formulário mostra mensagem clara e o evento continua como estava.
6. **Given** a lixeira, **Then** vale a confirmação e as regras da 043.
7. **Given** a janela, **Then** nunca abre direto no formulário.

### User Story 4 - Página com menos cards (Priority: P2)

Como pessoa da família, quero uma página do calendário mais limpa.

**Acceptance Scenarios**:

1. **Given** a página, **Then** não há mais o card do dia nem o formulário solto.
2. **Given** os próximos eventos, **Then** são linhas simples dentro do card do mês, em fonte menor, sem cards roxos.
3. **Given** o card de contas, **Then** vem recolhido e abre com um toque, como o histórico de compras (045).
4. **Given** a conexão, **Then** não há card: uma nota de rodapé de uma linha, em fonte bem pequena, com "Calendário Oraculum · conectado por <nome>" e "Desconectar" como link discreto (com a confirmação que já existe).
5. **Given** um alerta de conexão (membro sem compartilhamento, permissão negada, reconectar), **Then** só aparece quando existe, com o botão de reconectar.

### Edge Cases

- Evento apagado no Google enquanto a janela está aberta: editar ou marcar mostra "evento não encontrado" e ele sai da lista.
- Evento de vários dias: marca como feito e apaga, mas o lápis não aparece (Q6).
- Descrição com HTML vinda do Google: mostrada como texto, nunca interpretada.
- Janela aberta e troca de mês, idioma ou tema: a lista do dia acompanha os dados em memória.
- Sem conexão com o Google: nada de janela de eventos; o estado de conectar da 028 continua.

## Interface

- **Tela de referência**: sem mock; segue `docs/ui-guidelines.md` e o estilo da 053.
- **Estados**: carregando eventos (janela mostra o aviso e mantém contas e datas), erro de leitura com "tentar de novo", dia vazio, salvando, erro de salvar.
- **Celular** (021): folha de baixo (até 90% da altura) que cresce para tela cheia no formulário; desktop centralizada. Foco preso, volta ao dia tocado, Esc, toque fora e botão voltar fecham; 44 px, contraste, 360 px.
- **Temas e idiomas**: claro e escuro (046), pt e en (044) com textos novos nos dois dicionários.
- **PR**: prints de celular da página, do dia com vários eventos, com um feito, de um evento aberto com descrição, lápis e lixeira, de um dia vazio e do formulário de criar e de editar, nos dois temas.

## Requirements *(mandatory)*

- **FR-001**: Tocar num dia abre a janela com compromissos, aniversários, feriados e contas do dia; contrato de leitura no [Solutions](solutions.md).
- **FR-002**: O compromisso tem estado "feito", compartilhado pela família e guardado no evento do Google, sem banco próprio.
- **FR-003**: A leitura de eventos devolve a descrição e o estado "feito".
- **FR-004**: Editar compromisso grava no Google e vale para todos; falha deixa o evento como estava.
- **FR-005**: Apagar segue a 043 (qualquer usuário, só a ocorrência, 404 e 410 como sucesso, confirmação).
- **FR-006**: Compromisso feito não entra nos próximos eventos nem nos avisos.
- **FR-007**: A janela fecha por X, Esc, toque fora e voltar do celular; foco preso e devolvido.
- **FR-008**: A página perde o card do dia, o formulário solto e o card de conexão; contas recolhidas; nota de rodapé de conexão.

## Success Criteria

- **SC-001**: Criar um evento exige no máximo toque no dia, "Adicionar evento", preencher e salvar, sem rolar a página.
- **SC-002**: Marcar, editar e apagar atualizam a lista do dia sem recarregar o mês e valem para outro usuário após reler.
- **SC-003**: Janela utilizável por teclado, com foco preso, a 360 px, nos dois temas e idiomas.
- **SC-004 (aceite real do Rafael)**: com o Google real, marcar como feito, editar horário e descrição e conferir no Google e em outra conta.
