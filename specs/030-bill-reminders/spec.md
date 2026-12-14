# Feature Specification: Bill Reminders

**Feature Branch**: `spec/030-bill-reminders`

**Created**: 2026-12-14

**Status**: Approved (decisões do Grill incorporadas no modo autônomo, a revisar pelo Rafael)

**Input**: Feature 030 do Product Vision: criar lembretes recorrentes de contas (nome e dia de vencimento) que aparecem no calendário.

## Contexto e Limites

Contas a pagar são esquecidas. A família cadastra cada conta uma vez, com nome e dia do vencimento, e ela aparece todo mês no calendário da 028. Fora de escopo, como no Product Vision: valores, pagamento, histórico financeiro. Também fora: notificação, recorrência que não seja mensal, marcar como paga (Grill Q3, Q4, Q6).

### Decisões de Escopo (Grill)

- **Cadastro no app, ocorrências calculadas** (Q1); só mensal (Q3).
- **Dia 29, 30 ou 31** cai no último dia dos meses menores (Q2).
- **Criar, listar, alterar e excluir**; nomes repetidos permitidos, máximo de 100 por família (Q4, Q7).
- **Dentro da tela `#calendar`**, com o Google conectado (Q5); sem notificação (Q6).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Cadastrar uma conta (Priority: P1)

Como usuário da família, quero cadastrar uma conta com nome e dia de vencimento, para não esquecê-la.

**Independent Test**: Com o calendário conectado (Google simulado), cadastrar "Energia" no dia 10 e ver a conta no dia 10 do mês exibido.

**Acceptance Scenarios**:

1. **Given** o calendário aberto, **When** escolhe "+ Bill", informa nome e dia (1 a 31) e salva, **Then** a conta aparece na lista "Bills" e no dia de vencimento do mês exibido.
2. **Given** nome vazio ou com mais de 100 caracteres, ou dia fora de 1 a 31, **Then** o formulário mostra o erro e nada é enviado.
3. **Given** falha ao salvar, **Then** o formulário permanece aberto com os dados e a mensagem de erro.
4. **Given** a família já com 100 lembretes, **When** salva mais um, **Then** vê "Bill limit reached (100)" e nada é criado.

### User Story 2 - Ver as contas no calendário (Priority: P1)

**Independent Test**: Com contas cadastradas, navegar entre meses e dias.

**Acceptance Scenarios**:

1. **Given** a conta do dia 10, **When** o mês é exibido, **Then** o dia 10 tem a marca da conta, e o painel do dia lista "Energia" com o rótulo "Bill", junto dos eventos.
2. **Given** a conta do dia 31, **When** exibe fevereiro, abril, junho, setembro ou novembro, **Then** ela aparece no último dia do mês.
3. **Given** os dias de meses vizinhos que a grade mostra, **Then** as contas deles também aparecem.
4. **Given** nenhuma conta nem evento no dia, **Then** o painel mostra "No events on this day." (a mensagem da 028).
5. **Given** a falha do Google ao carregar eventos, **Then** as contas continuam visíveis e o erro dos eventos permanece como na 028.
6. **Given** a falha ao carregar a lista de contas, **Then** a seção "Bills" mostra o erro e "Try again", que relê só a lista; a grade e o painel de eventos seguem normais.

### User Story 3 - Alterar e excluir (Priority: P2)

**Acceptance Scenarios**:

1. **Given** uma conta na lista "Bills", **When** escolhe "Edit", altera nome ou dia e salva, **Then** a lista e o calendário refletem a mudança.
2. **Given** uma conta, **When** escolhe "Delete" e confirma, **Then** ela some da lista e de todos os meses.
3. **Given** a família sem contas, **Then** a seção "Bills" mostra "No bills yet."

### Edge Cases

- Duas contas no mesmo dia aparecem as duas.
- Conta de outra família nunca aparece nem pode ser alterada ou excluída (404).
- Com a conexão do Google em "reconectar" ou desconectada, a grade não é exibida (028) e as contas ficam guardadas; voltam ao reconectar.

## Interface

- **Tela de referência**: `docs/ui/mocks/calendar.png`; as contas entram na grade e no painel do dia existentes. Segue `docs/ui-guidelines.md`; textos em inglês.
- **Ações principais**: "+ Bill", "Edit", "Delete".
- **Estados**: carregando, vazio ("No bills yet."), erro, limite atingido.
- **Celular** (021): a partir de 360 px, a seção "Bills" fica abaixo do painel do dia, alvos de 44 px, sem rolagem horizontal. A marca da conta na grade é distinta da marca de evento e tem texto acessível (`aria-label` do dia cita "bill").
- **Menu**: nada muda; é a mesma `#calendar`.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O usuário DEVE poder criar um lembrete com nome (1 a 100) e dia de vencimento (1 a 31).
- **FR-002**: O lembrete DEVE ocorrer todo mês; em mês sem o dia, no último dia do mês.
- **FR-003**: As ocorrências DEVEM ser calculadas a cada mês exibido; o app NÃO DEVE gravar uma linha por ocorrência.
- **FR-004**: A grade e o painel do dia DEVEM mostrar as contas, distintas dos eventos do Google.
- **FR-005**: O usuário DEVE poder alterar e excluir o lembrete; a família tem no máximo 100.
- **FR-006**: Toda leitura e escrita DEVE ser restrita à família do usuário autenticado.
- **FR-007**: Esta feature NÃO DEVE ter valor, pagamento, "paga", histórico, notificação, recorrência além da mensal nem escrita no Google.

### Key Entities

- **Lembrete de conta** (por família): nome, dia de vencimento. Ocorrências são derivadas, não gravadas.

## Success Criteria *(mandatory)*

- **SC-001**: Depois de salvar, a conta aparece no dia certo sem recarregar a página (teste Playwright).
- **SC-002**: Para dia 29, 30 e 31, a ocorrência cai no último dia nos meses menores, inclusive fevereiro de ano bissexto (teste unitário do utilitário de datas).
- **SC-003**: Trocar de mês não gera chamada ao backend de contas: a lista é lida uma vez ao abrir a tela e as ocorrências são calculadas no navegador (teste Playwright).
- **SC-004**: O fluxo roda a 360 px, sem rolagem horizontal.

## Assumptions

- A Feature 028 está em `develop` (ou na base da branch) com `FamilyCalendar.tsx`, `calendarDates.ts` e a tela `#calendar`.
- Nenhum insumo externo é necessário.
