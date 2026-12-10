# Feature Specification: Shopping List Foundation

**Feature Branch**: `spec/012-shopping-list-foundation`

**Created**: 2026-12-08

**Status**: Draft

**Input**: Feature 012 do Product Vision: lista de compras, marcação de itens necessários e controle de status dos itens.

## Contexto e Limites

Esta feature estabelece uma lista de compras compartilhada pela família atual. Uma pessoa usuária autenticada poderá adicionar produtos do catálogo familiar à lista, marcar quais itens são necessários, alterar o status dos itens e consultar o estado atual da lista.

A lista representa intenção de compra, não um registro de compra realizada. A feature não registrará mercado, preço, quantidade adquirida, data de compra ou movimentação de despensa.

### Decisões de Escopo

- Os itens da lista representam produtos já cadastrados no catálogo da família.
- A feature não permite criar novos produtos durante o cadastro de um item da lista; o produto deve ser escolhido entre os produtos disponíveis no catálogo.
- A fundação contempla o status necessário e concluído. Concluir um item significa que ele foi marcado como tratado pela pessoa usuária e não cria uma compra registrada.
- Os itens não exigem quantidade nesta feature. Quantidades, conversões e unidades adicionais permanecem fora do escopo.
- Remover um item da lista é permitido antes ou após alterar seu status; remoção não gera histórico de compra nem altera a despensa.
- Histórico de alterações, reordenação manual, compartilhamento público, listas pessoais ou múltiplas listas não fazem parte desta feature.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Adicionar itens necessários à lista (Priority: P1)

Como pessoa usuária autenticada, quero adicionar produtos do catálogo à lista de compras da minha família para indicar o que precisamos adquirir.

**Why this priority**: A composição da lista é a capacidade mínima que gera valor para o planejamento doméstico.

**Independent Test**: Autenticar uma conta com família e catálogo preenchido, adicionar um produto à lista e consultar a lista confirmando que o item pertence à família.

**Acceptance Scenarios**:

1. **Given** uma pessoa autenticada com família e um produto existente no catálogo da família, **When** ela escolher o produto e confirmar a inclusão, **Then** o produto será apresentado na lista como necessário.
2. **Given** o formulário de inclusão, **When** a pessoa cancelar antes de confirmar, **Then** nenhum item será adicionado.
3. **Given** uma pessoa autenticada com família, **When** ela tentar adicionar um produto que não pertence ao catálogo da família atual, **Then** a operação será rejeitada sem divulgar o produto.
4. **Given** um produto já presente na lista da família, **When** a pessoa tentar adicioná-lo novamente no mesmo status necessário, **Then** o sistema não criará um item duplicado.
5. **Given** uma pessoa não autenticada ou uma conta sem família, **When** ela tentar adicionar um item, **Then** a operação será rejeitada sem alterar a lista.

### User Story 2 - Controlar o status dos itens (Priority: P1)

Como pessoa usuária autenticada, quero marcar itens como concluídos ou necessários novamente para acompanhar o que ainda precisa ser adquirido.

**Why this priority**: O controle de status permite que a lista continue útil após o usuário tratar um item.

**Independent Test**: Adicionar itens à lista, concluir um item, restabelecer o status necessário e confirmar que os estados são apresentados corretamente.

**Acceptance Scenarios**:

1. **Given** um item necessário da família atual, **When** a pessoa marcar o item como concluído, **Then** o item apresentará status concluído sem criar uma compra.
2. **Given** um item concluído da família atual, **When** a pessoa marcá-lo novamente como necessário, **Then** o item voltará ao status necessário.
3. **Given** uma pessoa autenticada, **When** ela tentar alterar ou remover um item de outra família, **Then** a operação será rejeitada sem modificar dados dessa família.
4. **Given** uma alteração de status confirmada, **When** a pessoa consultar novamente a lista, **Then** o estado confirmado será apresentado.
5. **Given** uma alteração cujo resultado não possa ser confirmado, **When** a interface não receber confirmação de sucesso nem rejeição, **Then** ela informará o resultado como desconhecido e não presumirá que o status mudou.

### User Story 3 - Consultar a lista da família (Priority: P1)

Como pessoa usuária autenticada, quero consultar os itens necessários e concluídos da minha família para saber o estado atual da lista.

**Why this priority**: Os itens só são úteis se forem recuperáveis e corretamente separados por família.

**Independent Test**: Criar itens em duas famílias e consultar cada lista, confirmando isolamento, estado dos itens e indicação de lista vazia.

**Acceptance Scenarios**:

1. **Given** itens cadastrados na lista da família atual, **When** a pessoa consultar a lista, **Then** verá o produto e o status de cada item pertencente à família.
2. **Given** uma família sem itens na lista, **When** a pessoa consultar a lista, **Then** verá uma indicação explícita de lista vazia.
3. **Given** duas famílias distintas, **When** uma pessoa consultar sua lista, **Then** não verá itens da outra família.
4. **Given** uma pessoa não autenticada ou sem família, **When** ela tentar consultar a lista, **Then** a operação será rejeitada.
5. **Given** uma falha de consulta, **When** a lista não puder ser recuperada, **Then** a interface informará a falha sem apresentá-la como lista vazia.
6. **Given** itens necessários e concluídos na família atual, **When** a pessoa consultar a lista, **Then** poderá distinguir os dois estados.

### Resultado das Alterações

1. **Given** uma inclusão, alteração de status ou remoção confirmada, **When** a interface receber confirmação válida, **Then** informará sucesso e apresentará o estado atualizado.
2. **Given** uma operação rejeitada, **When** a interface receber confirmação da rejeição, **Then** informará que o estado não foi alterado.
3. **Given** uma operação cujo resultado não pôde ser confirmado, **When** a interface não puder recuperar o estado atual, **Then** informará que o resultado permanece desconhecido sem afirmar sucesso ou rejeição.
4. **Given** resultado desconhecido, **When** a interface consultar novamente a lista, **Then** apresentará o estado observado sem repetir automaticamente a operação anterior.

### Edge Cases

- Um produto pode aparecer uma única vez na lista da família em cada status necessário ou concluído.
- Ao voltar um item concluído para necessário, o mesmo registro pode ser reaproveitado; a operação não cria um segundo item.
- Remover um item concluído ou necessário não cria histórico de compra nem altera o catálogo ou a despensa.
- Falha de consulta não deve ser apresentada como lista vazia.
- Perda de autenticação durante uma consulta ou alteração deve solicitar nova autenticação sem concluir a operação por conta própria.
- Falha ou interrupção não pode produzir uma alteração parcial sem resultado identificável.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema DEVE permitir que uma pessoa autenticada com família adicione à lista um produto existente no catálogo da família atual.
- **FR-002**: O item da lista DEVE referenciar o produto da família atual e DEVE preservar o isolamento dos dados por família.
- **FR-003**: O sistema NÃO DEVE permitir criar um novo produto ou reutilizar um produto de outra família durante a inclusão na lista.
- **FR-004**: O sistema DEVE impedir duplicação do mesmo produto na lista da família enquanto ele estiver no mesmo estado.
- **FR-005**: Cada item da lista DEVE possuir somente um status ativo entre necessário e concluído.
- **FR-006**: O sistema DEVE permitir alterar um item necessário para concluído e um item concluído novamente para necessário.
- **FR-007**: O sistema DEVE permitir remover um item da lista sem alterar o produto do catálogo, criar compra ou movimentar despensa.
- **FR-008**: O sistema DEVE permitir consultar os itens da família atual e indicar explicitamente quando a lista estiver vazia.
- **FR-009**: Consultas e alterações DEVEM exigir autenticação e uma família associada.
- **FR-010**: O sistema NÃO DEVE divulgar, consultar ou alterar itens de outra família em resposta a uma solicitação da família atual.
- **FR-011**: Falha de consulta NÃO DEVE ser apresentada como lista vazia.
- **FR-012**: A interface DEVE distinguir sucesso confirmado, rejeição confirmada e resultado desconhecido sem afirmar um estado não comprovado.
- **FR-013**: Após resultado desconhecido, a interface DEVE consultar novamente o estado atual sem repetir automaticamente a operação anterior.
- **FR-014**: Esta feature NÃO DEVE registrar quantidade adquirida, preço, mercado, data de compra, histórico de compra ou movimentação de despensa.
- **FR-015**: Esta feature NÃO DEVE oferecer múltiplas listas pessoais, compartilhamento público, reordenação manual ou criação de itens fora do catálogo familiar.

### Key Entities

- **Lista de compras**: Coleção pertencente à família atual e formada pelos itens que ela deseja adquirir.
- **Item da lista**: Referência a um produto do catálogo da família atual, com status necessário ou concluído.
- **Produto**: Registro já existente no catálogo familiar utilizado como referência por um item da lista.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Em 100% dos cenários válidos avaliados, o produto selecionado é apresentado na lista da família com o status necessário.
- **SC-002**: Em 100% dos cenários avaliados, o mesmo produto não é duplicado na lista da família no mesmo status.
- **SC-003**: Em 100% das alterações válidas avaliadas, necessário e concluído são preservados corretamente após nova consulta.
- **SC-004**: Em 100% das tentativas avaliadas sem autenticação, sem família ou com produto ou item de outra família, a operação é rejeitada.
- **SC-005**: Em 100% dos cenários avaliados, uma consulta de outra família não divulga itens e uma família vazia é distinguida de falha de consulta.
- **SC-006**: Em 100% dos cenários de resultado desconhecido, a interface não repete automaticamente a operação e consulta o estado atual ou informa que o resultado permanece desconhecido.
- **SC-007**: Em 100% dos cenários avaliados, concluir ou remover um item não cria compra, altera o catálogo ou movimenta a despensa.

## Assumptions

- As fundações existentes de autenticação, família e catálogo fornecem conta autenticada, família atual e produtos disponíveis.
- Os itens da lista referenciam produtos do catálogo; cadastro direto de nomes novos na lista não faz parte desta feature.
- Quantidade e unidade não são campos de compra nesta feature; o usuário encontra a unidade definida no produto do catálogo, mas não registra quantidade adquirida.
- Os status necessários são necessário e concluído; concluir não representa compra registrada.
- Uma família possui uma única lista compartilhada nesta fundação.
- Histórico de estados, múltiplas listas, compartilhamento público e reordenação não fazem parte desta feature.
