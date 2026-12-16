# Feature Specification: Family Calendar

**Feature Branch**: `spec/028-family-calendar`

**Created**: 2026-12-13

**Status**: Approved (decisões do Grill incorporadas no modo autônomo, a revisar pelo Rafael)

**Input**: Feature 028 do Product Vision: ver em calendário (mês e dia) os compromissos da família e criar novos pelo app, com o Google Calendar como armazenamento e canal de notificações.

## Contexto e Limites

Os adultos da casa não têm um lugar único para os compromissos. O app não guarda eventos: ele conecta um calendário do Google compartilhado entre os usuários da família, mostra seus eventos e cria novos nele. Fora de escopo, como no Product Vision: eventos armazenados no app, sincronização bidirecional, outros provedores, convites a pessoas de fora da família. Aniversários, feriados e contas ficam nas Features 029 e 030.

### Decisões de Escopo (Grill)

- **Calendário dedicado** (Q1): "Oraculum - <família>", criado no Google de quem conecta e compartilhado com o e-mail da conta de cada usuário da família (Q4).
- **Uma conexão por família** (Q2), com escopo mínimo `calendar.app.created` (Q3).
- **Ver e criar**; editar e excluir no Google (Q5). Fuso `America/Sao_Paulo`, leitura ao vivo (Q6).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Conectar o Google Calendar (Priority: P1)

Como usuário da família, quero conectar o calendário, para que todos vejam os mesmos eventos.

**Independent Test**: Com Google simulado, abrir "Calendar" sem conexão, conectar e voltar à tela com o calendário.

**Acceptance Scenarios**:

1. **Given** família sem conexão, **When** abre "Calendar", **Then** vê "Connect Google Calendar" e nenhum evento.
2. **Given** o consentimento concedido no Google, **When** volta ao app, **Then** o calendário "Oraculum - <família>" existe, está compartilhado com os usuários da família e a tela mostra o mês atual.
3. **Given** o consentimento negado ou o retorno com erro, **Then** a tela mostra "Could not connect Google Calendar" e permite tentar de novo; nada é gravado.
4. **Given** família conectada, **When** um usuário aceita um convite (018) e abre "Calendar", **Then** o calendário é compartilhado com ele.
5. **Given** família conectada, **When** o usuário escolhe "Disconnect", **Then** o vínculo e o token são apagados e a tela volta ao convite de conexão.

### User Story 2 - Ver o mês e o dia (Priority: P1)

**Independent Test**: Com eventos simulados, navegar entre meses e dias.

**Acceptance Scenarios**:

1. **Given** a família conectada, **When** abre o calendário, **Then** vê o mês atual com o dia de hoje destacado e marcas nos dias com evento.
2. **Given** o mês exibido, **When** escolhe um dia, **Then** o painel do dia lista os eventos com horário (ou "All day") e título, em ordem.
3. **Given** a navegação por mês anterior, próximo e "Today", **Then** os eventos do mês exibido são carregados do Google.
4. **Given** o Google indisponível, **Then** a tela mostra "Could not load events. Try again." com ação de tentar de novo, sem perder o mês exibido.
5. **Given** o acesso revogado no Google, **Then** a tela mostra "Reconnect Google Calendar".

### User Story 3 - Criar um evento (Priority: P1)

**Independent Test**: Criar um evento com horário e um de dia inteiro, e vê-los no calendário.

**Acceptance Scenarios**:

1. **Given** "+ Event", **When** informa título, data, início e fim e salva, **Then** o evento aparece no dia, no Google Calendar da família, com lembrete de 30 minutos.
2. **Given** "All day" marcado, **Then** início e fim ficam ocultos e o evento é de dia inteiro.
3. **Given** título vazio, ou fim antes do início, **Then** o formulário mostra o erro e nada é enviado.
4. **Given** uma falha do Google ao salvar, **Then** o formulário permanece aberto com os dados e a mensagem de erro.

### Edge Cases

- Dia sem eventos: "No events on this day."
- Evento que cruza a meia-noite ou de vários dias aparece em cada dia que ocupa.
- Eventos criados por outras pessoas direto no Google, no mesmo calendário, aparecem normalmente (leitura ao vivo).
- Falha ao compartilhar com um e-mail não derruba a conexão; a pessoa aparece como "not shared" (Grill K2).
- Usuário que sai da família não é removido do calendário do Google (limitação declarada, Grill Q4).

## Interface

- **Tela de referência**: `docs/ui/mocks/calendar.png` (grade do mês à esquerda, painel do dia à direita, "+ Event"). Segue `docs/ui-guidelines.md`; textos em inglês.
- **Ações principais**: conectar, navegar meses, escolher dia, criar evento, desconectar, tentar de novo.
- **Estados**: sem conexão, carregando, vazio, erro, reconectar.
- **Celular** (021): a partir de 360 px, grade acima e painel do dia abaixo, alvos de 44 px, sem rolagem horizontal. "Mês" do mock fica só como visão mensal; o dia é o painel.
- **Menu**: o item "Calendar", hoje desabilitado, passa a levar a `#calendar` (o frontend navega por hash, sem roteador).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Qualquer usuário da família DEVE poder conectar o Google Calendar da família; a família só tem uma conexão ativa.
- **FR-002**: A conexão DEVE criar um calendário dedicado e compartilhá-lo com o e-mail da conta de cada usuário da família, incluindo os que entrarem depois, na próxima abertura do calendário.
- **FR-003**: O app NÃO DEVE guardar eventos; só o vínculo, o identificador do calendário e o refresh token cifrado.
- **FR-004**: A tela DEVE exibir o mês e o dia com os eventos lidos do Google no momento.
- **FR-005**: O usuário DEVE poder criar um evento (título, data, dia inteiro ou início e fim, descrição opcional) com lembrete de 30 minutos.
- **FR-006**: Toda leitura e escrita DEVE ser restrita à família do usuário autenticado.
- **FR-007**: Acesso revogado ou token inválido DEVE virar o estado "reconectar", sem expor detalhes do Google.
- **FR-008**: O token NUNCA DEVE ser devolvido pela API nem registrado em log.
- **FR-009**: Esta feature NÃO DEVE editar nem excluir eventos, tratar recorrência, aniversários, feriados ou contas, nem convidar pessoas de fora da família.

### Key Entities

- **Conexão do calendário** (uma por família): calendário Google, quem conectou, refresh token cifrado.
- **Compartilhamento**: e-mails que já receberam acesso ao calendário.
- **Evento**: vive só no Google; o app o lê e cria.

## Success Criteria *(mandatory)*

- **SC-001**: Com o Google simulado, depois do retorno do callback a grade do mês atual aparece sem nenhum toque adicional (teste Playwright); do estado "sem conexão" até a página de consentimento do Google basta um toque em "Connect" no app (teste Playwright).
- **SC-002**: Um evento criado no app aparece no Google Calendar dos usuários da família. Verificação manual na T010, registrada no PR; no CI, só o `events.insert` simulado recebe os dados do formulário.
- **SC-003**: Cada mês exibido gera uma única chamada `events` ao backend e uma `events.list` ao Google, sem gravar evento no banco (teste de backend com Google simulado); o tempo de abertura (menos de 3 segundos com até 100 eventos) é medido à mão na T010.
- **SC-004**: O fluxo roda a 360 px, sem rolagem horizontal.

## Assumptions

- As Features 005, 018 e 021 estão em `develop`; o cliente OIDC da 005 é reaproveitado.
- Os insumos Google do Grill (API, escopo, redirect URI, chave) são fornecidos pelo Rafael; sem eles, a validação real fica pendente.
- O e-mail da conta de cada usuário é uma conta Google na maioria dos casos (Grill K2).
