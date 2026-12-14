# Feature Specification: Calendar Event Deletion

**Feature Branch**: `spec/043-calendar-event-deletion`

**Created**: 2026-12-14

**Status**: Approved (decisões do Grill incorporadas no modo autônomo, a revisar pelo Rafael)

**Input**: Feature 043 do Product Vision: apagar, no painel do dia do calendário da família, um evento do Google Calendar, com confirmação.

## Contexto e Limites

No aceite da 028 com a agenda real, o Rafael precisou apagar compromissos e o app não deixa (a 028 deixou editar e excluir no Google). Esta feature só acrescenta a exclusão de evento ao calendário "Oraculum - <família>"; o evento some no Google para todos. Fora de escopo, como no Product Vision: editar evento, apagar de outras agendas, desfazer ou lixeira, exclusão em lote.

### Decisões de Escopo (Grill)

- **Qualquer usuário da família** apaga qualquer evento do calendário (Q1).
- **Evento recorrente**: apaga só a ocorrência exibida (Q2).
- **Já apagado no Google** conta como sucesso; outras recusas mantêm o evento e mostram mensagem (Q3).
- **Confirmação inline** no item, e a tela remove o evento sem recarregar o mês (Q4, Q5).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Apagar um evento (Priority: P1)

Como usuário da família, quero apagar um evento criado por engano ou desmarcado, sem sair do app.

**Independent Test**: Com respostas simuladas, abrir um dia com evento, apagar e ver o item sumir.

**Acceptance Scenarios**:

1. **Given** um dia com eventos no painel, **Then** cada evento tem a ação "Delete".
2. **Given** o toque em "Delete", **Then** o item pede confirmação ("Delete" de confirmação e "Cancel") e nada é apagado ainda; "Cancel" volta ao estado normal.
3. **Given** a confirmação, **When** o Google apaga, **Then** o evento some do painel e da grade do mês (ponto e contagem do dia) sem nova leitura dos eventos, e some também no Google para os demais usuários.
4. **Given** um evento de vários dias, **Then** ele some de todos os dias em que aparecia.

### User Story 2 - Falhas claras (Priority: P2)

**Acceptance Scenarios**:

1. **Given** o Google recusa ou está fora, **Then** a tela mostra "Could not delete the event. Try again." e o evento continua na lista.
2. **Given** o evento já foi apagado no Google, **Then** é tratado como sucesso e o evento some.
3. **Given** a conexão exige reconexão (409), **Then** a tela segue o fluxo de reconectar da 028.
4. **Given** sessão expirada (401/403), **Then** a mensagem de entrar de novo, como nas demais telas.

### Edge Cases

- Duas pessoas apagando o mesmo evento: a segunda recebe sucesso (já apagado).
- Evento recorrente: só a ocorrência exibida some; a série segue no Google.
- Durante a exclusão o botão fica desabilitado, para não enviar duas vezes.
- Só um item pede confirmação por vez; abrir o formulário de evento ou conta não bloqueia a lista.

## Interface

- **Tela de referência**: sem mock; painel do dia da 028 (`calendar.png` como contexto), seguindo `docs/ui-guidelines.md`; textos em inglês, mesmo padrão de "Delete" com confirmação das contas (030).
- **Ações principais**: "Delete", confirmar, "Cancel".
- **Estados**: normal, confirmando, apagando, erro (mensagem no item).
- **Celular** (021): a partir de 360 px, alvos de 44 px e sem rolagem horizontal; a confirmação quebra linha em vez de estourar.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema DEVE oferecer "Delete" em cada evento do painel do dia, sempre com confirmação.
- **FR-002**: A exclusão DEVE ser feita no Google Calendar do calendário da família da sessão (contrato em [solutions.md](solutions.md)), nunca em outro calendário.
- **FR-003**: Falha do Google NÃO DEVE remover o evento da tela; "já apagado" (404/410) DEVE ser sucesso.
- **FR-004**: A tela DEVE remover o evento sem reler o mês.
- **FR-005**: NÃO DEVE haver edição, lixeira, desfazer, lote nem registro do evento ou do autor no app.

### Key Entities

Nenhuma nova. O evento continua só no Google.

## Success Criteria *(mandatory)*

- **SC-001**: Em dois toques (Delete e confirmar) o evento some da tela sem nova chamada de leitura (teste Playwright contando requisições).
- **SC-002**: Recusa do Google mantém o evento e mostra a mensagem; 404/410 do Google remove o evento (testes de backend e Playwright).
- **SC-003**: Sem conexão ou com família de outro usuário, nada é chamado no Google (teste de backend).
- **SC-004**: O fluxo roda a 360 px, sem rolagem horizontal e com alvos de 44 px.
- **SC-005**: Validação real: o evento apagado no app deixa de aparecer no Google Calendar (aceite do Rafael, T006).

## Assumptions

- A Feature 028 está em `develop` e o calendário foi criado pelo app, com o escopo `calendar.app.created`.
- Os usuários da família já têm acesso de escrita ao calendário no Google (028), então a exclusão pelo app não amplia permissões.
