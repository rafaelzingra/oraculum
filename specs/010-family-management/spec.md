# Feature Specification: Family Management

**Feature Branch**: `spec/010-family-management`

**Created**: 2026-12-06

**Status**: Draft

**Input**: Feature 010 do Product Vision: edição da família, administração de membros, dados da família e operações administrativas.

## Contexto e Limites

As Features 003 e 004 estabeleceram a criação e consulta da família atual e o cadastro, consulta, identificação de responsáveis e remoção de membros. A Feature 006 fornece a base visual dos fluxos existentes.

Esta feature amplia a administração da família atual com edição do nome da família e dos nomes dos membros e identificação de um responsável principal, preservando as operações existentes. O responsável principal é uma informação sobre um membro da família, não uma conta ou permissão administrativa.

Convites, contas próprias para membros, papéis de acesso, múltiplas famílias, exclusão da família e funcionalidades de calendário não fazem parte desta feature.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Atualizar dados da família (Priority: P1)

Como pessoa usuária autenticada, quero alterar o nome da minha família para manter seus dados atualizados.

**Why this priority**: O nome identifica a unidade doméstica e pode precisar de correção após sua criação.

**Independent Test**: Autenticar uma conta com família, alterar o nome e consultar novamente os dados, confirmando que a alteração persistiu e não afetou outra família.

**Acceptance Scenarios**:

1. **Given** uma pessoa autenticada com família, **When** ela salvar um nome válido, **Then** o nome atualizado será apresentado e permanecerá disponível em consultas posteriores.
2. **Given** uma edição do nome, **When** a pessoa cancelar antes de salvar, **Then** o nome persistido permanecerá inalterado.
3. **Given** um nome ausente, vazio, composto apenas por espaços ou fora do limite permitido, **When** a pessoa tentar salvar, **Then** a alteração será rejeitada e o nome anterior permanecerá.
4. **Given** uma pessoa sem autenticação válida ou sem família associada, **When** ela tentar editar uma família, **Then** a operação será rejeitada sem alteração.
5. **Given** duas famílias distintas, **When** a pessoa tentar editar uma família à qual sua conta não está associada, **Then** a operação será rejeitada sem alterar dados ou revelar informações da outra família.

### User Story 2 - Atualizar dados de membros (Priority: P1)

Como pessoa usuária autenticada, quero corrigir o nome de um membro da minha família para manter a relação de pessoas cadastradas atualizada.

**Why this priority**: A administração de membros deve permitir corrigir dados sem remover e recriar a pessoa.

**Independent Test**: Alterar o nome de um membro da família atual e consultar novamente a lista, verificando a persistência e a preservação da identidade, associação à família, responsabilidade e eventual designação principal desse membro.

**Acceptance Scenarios**:

1. **Given** um membro da família atual, inclusive um responsável principal, **When** a pessoa autenticada salvar um nome válido, **Then** o nome atualizado será apresentado e persistido para o mesmo membro, preservando sua identidade, associação à família, responsabilidade e eventual designação principal.
2. **Given** uma edição do nome de um membro, **When** a pessoa cancelar antes de salvar, **Then** os dados persistidos do membro permanecerão inalterados.
3. **Given** um nome ausente, vazio, composto apenas por espaços ou fora do limite permitido, **When** a pessoa tentar salvar, **Then** a alteração será rejeitada e o nome anterior permanecerá.
4. **Given** um membro inexistente ou pertencente a outra família, **When** uma pessoa tentar editá-lo, **Then** a operação será rejeitada sem alterar dados ou revelar informações de outra família.
5. **Given** os fluxos existentes de adicionar, consultar, marcar ou desmarcar responsabilidade e remover membros, **When** forem utilizados após a atualização, **Then** continuarão disponíveis para a família atual.

### User Story 3 - Identificar responsável principal (Priority: P2)

Como pessoa usuária autenticada, quero identificar o responsável principal entre os responsáveis da minha família para saber quem é a referência principal da unidade doméstica.

**Why this priority**: O Product Vision prevê a identificação de um responsável principal, sem que isso substitua os responsáveis já existentes.

**Independent Test**: Marcar dois membros como responsáveis, selecionar um como principal e consultar novamente a família, confirmando que há no máximo um principal e que ambos continuam responsáveis.

**Acceptance Scenarios**:

1. **Given** um membro responsável da família atual, **When** a pessoa autenticada o selecionar como principal, **Then** ele será identificado como responsável principal nas consultas posteriores.
2. **Given** um responsável principal e outro membro responsável da mesma família, **When** o segundo for selecionado como principal, **Then** ele será o único principal e o primeiro continuará responsável.
3. **Given** que ainda não há responsável principal, **When** a pessoa consultar a família, **Then** essa ausência será indicada sem exigir a criação ou seleção de um membro.
4. **Given** um responsável principal, **When** a pessoa remover sua designação principal, **Then** a família ficará sem principal e o membro continuará responsável.
5. **Given** o responsável principal, **When** ele for desmarcado como responsável ou removido da família, **Then** a designação principal será removida e não apontará para membro inexistente ou não responsável.
6. **Given** um membro que não é responsável ou não pertence à família atual, **When** alguém tentar selecioná-lo como principal, **Then** a operação será rejeitada sem alterar dados.
7. **Given** uma família existente com membros responsáveis antes da introdução desta feature, **When** a feature passar a estar disponível, **Then** nenhum deles será designado principal automaticamente e a família poderá permanecer sem principal.
8. **Given** operações concorrentes de seleção de principal, remoção de membro ou alteração de responsabilidade, **When** as operações forem concluídas, **Then** a família terá no máximo um principal, que, se existir, será um membro existente e responsável da própria família.

### Resultado das Alterações

1. **Given** uma alteração cuja persistência foi confirmada, **When** a interface receber a confirmação, **Then** informará sucesso e apresentará o estado confirmado.
2. **Given** uma alteração cuja falha foi confirmada, **When** a interface receber a confirmação da falha, **Then** informará que a alteração não foi realizada, sem apresentar sucesso.
3. **Given** uma alteração cujo resultado não pôde ser confirmado, **When** a interface não receber confirmação de sucesso nem de falha, **Then** informará que o resultado é desconhecido e não afirmará que a alteração foi ou não realizada.
4. **Given** um resultado desconhecido, **When** a interface consultar novamente os dados e a consulta tiver sucesso, **Then** apresentará o estado atual consultado, sem presumir que ele comprove o resultado da operação original.
5. **Given** um resultado desconhecido, **When** a nova consulta também não puder confirmar o estado atual, **Then** a interface informará que o estado permanece desconhecido, sem apresentar sucesso.

### Edge Cases

- Nomes de famílias ou membros podem se repetir; a edição não deve alterar outra entidade com o mesmo nome.
- Espaços externos são removidos antes da validação; espaços internos e capitalização são preservados.
- Família sem membros ou sem responsável principal apresenta estado vazio explícito.
- Múltiplos membros podem continuar marcados como responsáveis; no máximo um deles pode ser principal.
- Operações concorrentes de seleção de principal, remoção de membro ou alteração de responsabilidade não podem deixar mais de um principal, nem principal não responsável ou removido.
- Falha confirmada ou perda de autenticação não pode ser apresentada como sucesso; resultado desconhecido não pode ser apresentado como sucesso nem como falha confirmada.
- Uma operação não deve produzir alterações parciais, mesmo quando sua resposta não chega à interface.
- Uma pessoa autenticada sem família mantém acesso ao fluxo existente de criação, sem poder administrar família ou membros inexistentes.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema DEVE permitir que a pessoa autenticada edite o nome da família associada à sua conta e consulte o nome persistido.
- **FR-002**: O sistema DEVE permitir que a pessoa autenticada edite o nome de um membro da família atual, preservando sua identidade, associação à família, estado de responsabilidade e eventual designação de responsável principal.
- **FR-003**: Os nomes editados DEVEM conter de 2 a 50 caracteres após a remoção de espaços externos; nomes inválidos DEVEM ser rejeitados sem alteração dos dados persistidos.
- **FR-004**: A edição NÃO DEVE exigir nome único para famílias ou membros e NÃO DEVE modificar outra entidade com nome igual.
- **FR-005**: O sistema DEVE permitir selecionar, substituir e remover a designação de responsável principal entre membros responsáveis da família atual.
- **FR-006**: Uma família PODE ter nenhum responsável principal e NÃO DEVE ter mais de um. O principal, quando existir, DEVE ser um membro existente e responsável da própria família. Esses invariantes DEVEM ser mantidos inclusive em operações concorrentes de seleção de principal, remoção de membro e alteração de responsabilidade. A designação NÃO DEVE conceder acesso ou permissões.
- **FR-007**: A remoção de um membro principal ou de seu estado de responsável DEVE remover sua designação principal, preservando os demais membros e responsáveis.
- **FR-008**: As operações de administração DEVEM exigir autenticação e uma família associada, e DEVEM restringir consulta e alteração aos dados da família atual.
- **FR-009**: Tentativas de acessar ou alterar família ou membro de outra família DEVEM ser rejeitadas sem alteração nem divulgação de seus dados.
- **FR-010**: O sistema DEVE manter os fluxos existentes de criação e consulta de família e de adição, consulta, marcação e desmarcação de responsabilidade e remoção de membros.
- **FR-011**: A interface DEVE permitir editar e cancelar alterações e identificar o responsável principal ou sua ausência. DEVE distinguir sucesso confirmado, falha confirmada e resultado desconhecido, sem apresentar sucesso ou falha quando não houver confirmação.
- **FR-012**: Alterações com sucesso confirmado DEVEM persistir e ser recuperáveis em consultas posteriores; falhas confirmadas NÃO DEVEM efetivar a alteração. Uma operação NÃO DEVE produzir alterações parciais. Quando o resultado for desconhecido, a interface DEVE informar essa condição e consultar novamente o estado; se a consulta falhar, DEVE manter a indicação de estado desconhecido. Uma consulta bem-sucedida DEVE apresentar o estado atual sem presumir que ele comprove o resultado da operação original.
- **FR-013**: Family Members NÃO DEVEM receber contas próprias, convites, credenciais, papéis ou permissões por esta feature.
- **FR-014**: A feature NÃO DEVE introduzir exclusão ou troca de família, múltiplas famílias por conta, convites, integrações externas ou funcionalidades de calendário.
- **FR-015**: Famílias existentes PODEM ter responsáveis sem responsável principal; a introdução desta feature NÃO DEVE designar principal automaticamente.

### Key Entities

- **Família**: Unidade doméstica associada à pessoa usuária autenticada, com nome editável e membros pertencentes a ela.
- **Membro da família**: Pessoa representada na família, com nome editável e estado de responsabilidade; não possui conta própria.
- **Responsável principal**: Designação opcional de um membro responsável da própria família, sem atribuição de permissões.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Em 100% dos cenários de aceitação com nomes válidos, alterações de família e membro são recuperadas corretamente em uma nova consulta.
- **SC-002**: Em 100% dos cenários de nome inválido ou cancelamento, os dados persistidos anteriores permanecem inalterados.
- **SC-003**: Em 100% das tentativas de acesso ou alteração entre famílias e sem autenticação válida, a operação é rejeitada sem exposição ou modificação dos dados protegidos.
- **SC-004**: Em 100% dos cenários de seleção, substituição, remoção e concorrência entre seleção, remoção e alteração de responsabilidade, cada família apresenta no máximo um principal, que, se existir, é membro existente e responsável da própria família; os demais responsáveis são preservados.
- **SC-005**: Em 100% dos cenários de remoção ou desmarcação do responsável principal, a família deixa de apontar para aquele membro como principal.
- **SC-006**: Todos os fluxos existentes de criação e consulta de família e administração mínima de membros usados na aceitação continuam funcionando após as alterações.
- **SC-007**: Em 100% dos cenários avaliados de sucesso confirmado, falha confirmada e resultado desconhecido, a interface distingue os três resultados, não apresenta sucesso indevido e não presume o resultado original a partir do estado consultado.
- **SC-008**: Em 100% dos cenários avaliados de falha ou resultado desconhecido, a operação não produz alterações parciais; após resultado desconhecido, a interface apresenta o estado consultado ou informa que ele permanece desconhecido.
- **SC-009**: Em 100% dos cenários de famílias existentes com responsáveis, nenhum principal é designado automaticamente pela introdução da feature.

## Assumptions

- As Features 002 a 004 fornecem autenticação, família atual e administração mínima de membros; a Feature 006 fornece os padrões visuais existentes.
- A conta continua associada a no máximo uma família; esta feature não altera o modelo de autenticação nem a associação existente.
- O responsável principal é opcional e escolhido entre membros já marcados como responsáveis; outros membros podem continuar responsáveis.
- Nome é o dado existente de família e membro abrangido pela edição nesta feature; datas de nascimento, observações e funcionalidades de calendário não são introduzidas aqui.
- Testes automatizados e Playwright aplicáveis aos fluxos de interface seguirão o processo TDD e os quality gates da governança.
