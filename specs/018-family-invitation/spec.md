# Feature Specification: Family Invitation

**Feature Branch**: `spec/018-family-invitation`

**Created**: 2026-12-12

**Status**: Approved (decisões do Grill incorporadas)

**Input**: Feature 018 do Product Vision: o usuário gera um convite (link ou código) e outra pessoa, entrando com Google, passa a fazer parte da mesma família e vê os mesmos dados.

## Contexto e Limites

Hoje cada família tem um único usuário (Feature 003). A outra pessoa adulta da casa não vê a lista de compras, a despensa nem as compras. Esta feature permite que um usuário da família convide outra pessoa. Depois de entrar com Google e aceitar, essa pessoa passa a usar a mesma família, com os mesmos dados e as mesmas ações.

### Decisões de Escopo

- **Usuário da família não é Membro da família.** Membros (Feature 004) são pessoas da casa sem conta própria e continuam assim (AI Handbook, "Family Members"). Aceitar um convite cria só o vínculo do usuário com a família; nenhum Membro é criado, alterado ou associado automaticamente.
- **Sem papéis.** Todos os usuários de uma família têm as mesmas permissões, inclusive para gerar convites (Fora de escopo do Product Vision: papéis e permissões diferentes).
- **Uma família por usuário** (Decisão tomada). Quem já pertence a uma família não pode aceitar convite de outra. Não há troca, fusão ou saída de família nesta feature.
- **Entrada com Google** (Decisão tomada). A tela do convite oferece o Google Login da Feature 005 a quem não está autenticado.
- **Convite por link, válido por 7 dias, uso único** (Grill Q1, Q2, Q3). Quem gerou envia o link pelo canal que preferir.
- **No máximo 2 usuários por família** (Grill Q4), como no Problema do Product Vision. Remover usuário está fora de escopo, então o limite evita acessos que não podem ser desfeitos.
- **A tela da família mostra quem tem acesso** (Grill Q5): o email de cada conta vinculada, só para leitura.
- **Quem já tem família é sempre recusado** (Grill Q6), mesmo que a família dela esteja vazia.
- **Sessão local também aceita** (Grill Q7): uma pessoa já autenticada com conta local (Feature 002) pode aceitar. O Google Login é o meio de entrada oferecido na tela do convite.
- Fora de escopo, como no Product Vision: envio de email, papéis, várias famílias por usuário, saída ou remoção de usuário.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Gerar um convite (Priority: P1)

Como usuário de uma família, quero gerar um convite para enviar à outra pessoa da casa pelo canal que eu preferir (mensagem, por exemplo).

**Why this priority**: Sem convite não há como a segunda pessoa entrar. É a metade inicial do valor da feature.

**Independent Test**: Com um usuário que tem família, gerar o convite na tela da família e verificar que ele aparece pronto para copiar e compartilhar, com a validade visível. Outra família não consegue ver nem usar esse convite.

**Acceptance Scenarios**:

1. **Given** um usuário com família, **When** ele gera um convite, **Then** o convite aparece na tela da família pronto para copiar, com a validade.
2. **Given** um usuário com família, **When** ele copia o convite, **Then** o conteúdo copiado basta para outra pessoa chegar à aceitação, sem outra informação.
3. **Given** um usuário sem família, **When** ele tenta gerar um convite, **Then** a operação é recusada.
4. **Given** um usuário de outra família, **When** ele tenta consultar ou invalidar o convite, **Then** a operação é recusada sem revelar se o convite existe.
5. **Given** a família já tem 2 usuários, **When** um usuário tenta gerar um convite, **Then** a operação é recusada com o motivo.

---

### User Story 2 - Aceitar o convite e ver os mesmos dados (Priority: P1)

Como pessoa convidada, quero abrir o convite, entrar com Google e confirmar a entrada para usar a mesma família que quem me convidou.

**Why this priority**: É o resultado esperado da feature: as duas pessoas veem e alteram os mesmos dados.

**Independent Test**: Gerar um convite com o usuário A. Com o usuário B, sem família, abrir o convite, entrar e confirmar. Verificar que B vê a mesma família, os mesmos Membros, a mesma lista de compras, a mesma despensa e as mesmas compras de A. Um item adicionado por B aparece para A.

**Acceptance Scenarios**:

1. **Given** um convite válido e uma pessoa não autenticada, **When** ela abre o convite, **Then** vê o nome da família que a convidou e a opção de entrar com Google, e depois de entrar volta ao convite para confirmar.
2. **Given** um convite válido e uma pessoa autenticada sem família, **When** ela confirma a entrada, **Then** passa a pertencer à família do convite e é levada à aplicação com os dados dessa família.
3. **Given** dois usuários da mesma família, **When** um deles cria, altera ou consulta qualquer dado da família (Membros, produtos, estabelecimentos, lista de compras, despensa, compras), **Then** o outro vê o mesmo resultado, sem nenhuma diferença de permissão.
4. **Given** um convite válido, **When** a pessoa abre o convite e desiste sem confirmar, **Then** nada muda: ela continua sem família e o convite continua válido.
5. **Given** uma pessoa autenticada que já pertence a uma família (a mesma ou outra), **When** ela abre um convite, **Then** a entrada é recusada com o motivo, e sua família e o convite não mudam.
6. **Given** um convite expirado, já usado, invalidado ou inexistente, **When** alguém o abre, **Then** vê que o convite não vale mais, sem saber de qual família era, e nada muda.
7. **Given** duas pessoas aceitando ao mesmo tempo o mesmo convite, **When** as duas confirmam, **Then** só uma entra na família, e a outra vê que o convite não vale mais.
8. **Given** uma família com 2 usuários e um convite gerado antes de atingir o limite, **When** alguém tenta aceitá-lo, **Then** a entrada é recusada com o motivo e nada muda.
9. **Given** a aceitação confirmada, **When** qualquer um dos dois usuários abre a tela da família, **Then** vê os emails das duas contas com acesso.

---

### User Story 3 - Invalidar um convite (Priority: P2)

Como usuário da família, quero invalidar um convite que enviei por engano ou para a pessoa errada, para que ninguém entre com ele.

**Why this priority**: Reduz o risco de um link compartilhado no lugar errado. A feature entrega valor sem isso, porque o convite expira.

**Independent Test**: Gerar um convite, invalidá-lo e verificar que abri-lo mostra que o convite não vale mais.

**Acceptance Scenarios**:

1. **Given** um convite válido, **When** um usuário da família o invalida, **Then** o convite deixa de valer imediatamente e some da tela da família.
2. **Given** um convite válido, **When** um usuário da família gera um novo convite, **Then** o anterior é invalidado e só o novo vale.

---

### Edge Cases

- Pessoa não autenticada que desiste do Google Login: volta ao convite sem nada alterado.
- Convite que expira entre a abertura e a confirmação: a confirmação é recusada como convite que não vale mais.
- O usuário que gerou o convite abre o próprio convite: recusado, porque já pertence à família.
- Pessoa que entrou com conta local (Feature 002) e já está autenticada: o convite trata a sessão existente como qualquer usuário autenticado (Grill Q7).
- Duplo clique ou reenvio na confirmação: no máximo um vínculo é criado.
- Falha ao confirmar (rede, servidor): a pessoa não é informada de que entrou sem o vínculo ter sido gravado. Uma nova tentativa não cria vínculo duplicado.
- Dois usuários editando o mesmo dado ao mesmo tempo seguem as regras das features que já existem. Esta feature não cria tratamento novo de concorrência entre usuários.

## Interface

- **Tela de referência**: `docs/ui/mocks/family.png`. O convite é uma ação nova na área de membros da tela da família. O mock não define o visual dessa ação.
- **Ações principais**:
  - Tela da família: "Convidar pessoa" gera o convite e mostra o link ativo com a validade, "Copiar link" e "Invalidar". Quando a família já tem 2 usuários, "Convidar pessoa" não aparece e a tela explica o limite. A lista "Pessoas com acesso" mostra o email de cada conta vinculada.
  - Tela do convite: nome da família, "Entrar com Google" (se não autenticado), "Entrar na família" (confirmar) e "Agora não".
- **Estados**: tela da família sem convite ativo, gerando, com erro ao gerar e com o limite de usuários atingido; lista de acesso carregando e com erro. Tela do convite carregando, válido, inválido (expirado, usado, invalidado ou inexistente, com uma única mensagem), recusado porque a pessoa já tem família, recusado porque a família atingiu o limite e erro ao confirmar. Erro nunca aparece como "sem convite".
- **Celular**: a tela do convite funciona a partir de 360 px, com "Entrar na família" como ação principal em destaque. "Copiar link" usa a área de transferência e, quando o navegador oferece, o compartilhamento nativo do celular.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema DEVE permitir que qualquer usuário de uma família gere um convite para essa família.
- **FR-002**: O convite DEVE ser um link que leva à tela de aceitação sem outra informação.
- **FR-003**: O convite DEVE ser impossível de adivinhar e não pode revelar dados da família a quem não o possui.
- **FR-004**: O convite DEVE expirar 7 dias depois de gerado, e a data e a hora de expiração DEVEM ser exibidas.
- **FR-005**: Cada família DEVE ter no máximo um convite válido por vez. Gerar um novo invalida o anterior.
- **FR-006**: Um convite DEVE poder ser aceito uma única vez, inclusive com aceitações concorrentes. Depois de aceito, passa a ser tratado como convite que não vale mais.
- **FR-007**: A aceitação DEVE exigir usuário autenticado sem família e confirmação explícita depois de mostrar o nome da família.
- **FR-008**: A aceitação DEVE associar o usuário à família do convite, dando acesso a todos os dados da família com as mesmas permissões dos demais usuários.
- **FR-009**: A família DEVE ter no máximo 2 usuários. Gerar convite com 2 usuários na família é recusado, e aceitar um convite que levaria a família além de 2 usuários é recusado com o motivo.
- **FR-010**: O sistema DEVE recusar convite expirado, usado, invalidado ou inexistente com a mesma resposta, sem indicar qual é o caso nem a família.
- **FR-011**: Usuários da família DEVEM poder invalidar o convite ativo.
- **FR-012**: A tela do convite DEVE oferecer o Google Login a quem não está autenticado e retornar ao convite depois do login, sem perder o convite.
- **FR-013**: Aceitar um convite NÃO DEVE criar, alterar ou associar Membros da família.
- **FR-014**: A tela da família DEVE mostrar, só para leitura, o email de cada conta vinculada à família, visível para os usuários dessa família e para ninguém mais.
- **FR-015**: Nenhum dado de outra família DEVE ser acessível por meio de convite, inclusive o nome da família de um convite inválido.

### Key Entities

- **Convite da família**: pertence a uma família; tem validade, situação (válido, usado, invalidado, expirado) e o usuário que o gerou. Não guarda dados da pessoa convidada antes da aceitação.
- **Vínculo usuário-família** (Feature 003): passa a existir para mais de um usuário na mesma família. Cada usuário continua com no máximo um vínculo.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Uma pessoa sem família recebe o convite, entra com Google e passa a ver os dados da família em até 3 telas depois de abrir o convite (convite, login, confirmação).
- **SC-002**: Depois da aceitação, uma alteração feita por um usuário aparece para o outro na próxima consulta, em 100% das áreas da família (Membros, produtos, estabelecimentos, lista de compras, despensa, compras).
- **SC-003**: Nenhuma combinação de convite expirado, usado, invalidado, inexistente ou de outra família dá acesso a dados ou revela o nome da família.
- **SC-004**: Aceitações simultâneas nunca deixam um usuário em duas famílias nem ultrapassam os limites de FR-006 e FR-009.
- **SC-005**: Nenhum Membro da família é criado ou alterado por um convite.

## Assumptions

- O compartilhamento do convite é feito pela própria pessoa, fora do Oraculum (copiar e colar ou compartilhamento nativo). Não há envio de email.
- As features existentes já filtram todos os dados pela família do usuário autenticado. Por isso, um segundo usuário vê os mesmos dados sem mudar nenhuma delas.
- A edição da família (Feature 010) passa a valer para qualquer usuário da família, sem regra nova.
