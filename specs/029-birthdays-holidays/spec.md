# Feature Specification: Birthdays & Holidays

**Feature Branch**: `spec/029-birthdays-holidays`

**Created**: 2026-12-14

**Status**: Approved (decisões do Grill incorporadas no modo autônomo, a revisar pelo Rafael)

**Input**: Feature 029 do Product Vision: aniversários dos membros (data de nascimento da 004) e feriados aparecem no calendário da família.

## Contexto e Limites

O calendário da 028 mostra só compromissos do Google. Esta feature acrescenta, na mesma tela, os aniversários dos membros e os feriados nacionais, derivados a cada leitura e só de leitura. Fora de escopo, como no Product Vision: datas comemorativas personalizadas além dos aniversários dos membros. Também ficam fora feriados estaduais e municipais, e qualquer escrita no Google (Grill Q2, Q4).

A 004 não guardou a data de nascimento; esta feature a acrescenta como campo opcional do membro (Grill Q1).

### Decisões de Escopo (Grill)

- **Data opcional no membro** (Q1), editada por quem edita o nome (Q5).
- **Derivados na leitura**, sem gravar nem escrever no Google (Q2); só aparecem com o calendário conectado (Q3).
- **Feriados nacionais do Brasil**, calculados no código (Q4). Aniversário de 29/02 cai em 28/02 nos anos não bissextos (Q6).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Informar a data de nascimento (Priority: P1)

Como usuário da família, quero registrar a data de nascimento de um membro, para que o aniversário apareça no calendário.

**Independent Test**: Editar um membro, salvar a data e recarregar a tela da família.

**Acceptance Scenarios**:

1. **Given** um membro sem data, **When** informa a data e salva, **Then** a data aparece na edição do membro depois de recarregar.
2. **Given** um membro com data, **When** limpa o campo e salva, **Then** o membro fica sem data.
3. **Given** uma data futura ou anterior a 1900, **Then** o formulário mostra o erro e nada é salvo.

### User Story 2 - Ver aniversários e feriados no calendário (Priority: P1)

**Independent Test**: Com membros e eventos simulados, navegar pelos meses.

**Acceptance Scenarios**:

1. **Given** a família conectada e um membro com data, **When** abre o mês do aniversário, **Then** o dia tem marca de aniversário e o painel do dia mostra "<Nome>'s birthday (turns N)".
2. **Given** um mês com feriado nacional, **Then** o dia tem marca de feriado e o painel mostra o nome do feriado.
3. **Given** um dia com evento, conta (030), aniversário e feriado, **Then** o painel lista aniversários, feriados (os dois como "All day"), contas e depois os eventos, nessa ordem.
4. **Given** membro sem data, **Then** nenhum aniversário dele aparece.
5. **Given** falha ao carregar aniversários e feriados, **Then** os eventos do Google continuam visíveis e a tela avisa "Could not load birthdays and holidays."; falha dos eventos do Google não esconde aniversários e feriados.

### Edge Cases

- Membro nascido em 29/02: aparece em 28/02 nos anos não bissextos.
- Aniversário no ano de nascimento não aparece (só a partir do ano seguinte; "turns" é a idade que completa).
- Membro removido deixa de aparecer; nome editado aparece com o novo nome.
- Sem conexão do Google, a tela segue a 028 (só o convite).

## Interface

- **Tela de referência**: `docs/ui/mocks/calendar.png` (marcas de cor nos dias, painel do dia). Segue `docs/ui-guidelines.md`; textos em inglês.
- **Ações principais**: informar ou limpar a data do membro; ver marcas e itens no painel do dia.
- **Estados**: dia sem nada continua "No events on this day."; erro parcial como na US2.5.
- **Celular** (021): a partir de 360 px, sem rolagem horizontal, alvos de 44 px; a marca não é o único indicador (o painel traz o texto).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O membro DEVE poder ter uma data de nascimento opcional, não futura e a partir de 1900, editável por quem edita o nome do membro.
- **FR-002**: O calendário conectado DEVE mostrar, em cada mês, os aniversários dos membros da família e os feriados nacionais do Brasil.
- **FR-003**: Aniversários e feriados DEVEM ser derivados na leitura; NÃO DEVEM ser gravados no banco nem no Google.
- **FR-004**: Aniversários e feriados DEVEM ser só de leitura e distinguíveis dos eventos (marca e rótulo).
- **FR-005**: Toda leitura DEVE ser restrita à família do usuário autenticado.
- **FR-006**: Esta feature NÃO DEVE incluir datas comemorativas personalizadas, feriados estaduais ou municipais, nem editar a 028.

### Key Entities

- **Membro da família**: ganha `birthDate` opcional.
- **Data especial**: aniversário ou feriado do período; não persiste.

## Success Criteria *(mandatory)*

- **SC-001**: Com um membro com data e um feriado no mês, a grade mostra as duas marcas e o painel do dia mostra os textos (teste Playwright).
- **SC-002**: Cada mês exibido gera uma única chamada `special-dates` ao backend, sem gravar nada (teste de backend e Playwright).
- **SC-003**: Os feriados de 2024 a 2030 batem com o calendário oficial, incluindo a Sexta-feira Santa (teste unitário).
- **SC-004**: O fluxo roda a 360 px, sem rolagem horizontal.

## Assumptions

- As Features 004, 010 e 028 estão em `develop`; a tela do calendário e o `events` da 028 não mudam de contrato.
- Sem insumo externo: nenhuma validação real pendente.
