# Feature Specification: Pantry Foundation

**Feature Branch**: `spec/015-pantry-foundation`

**Created**: 2026-12-09

**Status**: Draft

**Input**: Feature 015 do Product Vision: controle de despensa, quantidade disponível e histórico de entrada de produtos. Esta especificação limita a quantidade apresentada ao total de entradas registradas, não ao estoque físico atual.

## Contexto e Limites

Uma pessoa autenticada poderá registrar entradas de produtos que sua família recebeu e consultar o total registrado de quantidades recebidas e o histórico dessas entradas.

### Decisões de Escopo

- Cada entrada registra um produto do catálogo da família, uma quantidade positiva na unidade cadastrada para o produto e a data em que a entrada foi registrada.
- Cada entrada é preservada separadamente. O total registrado de um produto corresponde à soma das quantidades de suas entradas.
- Produtos sem entradas ainda não fazem parte da despensa e não aparecem como itens com quantidades recebidas registradas.
- O total apresentado representa apenas as quantidades recebidas e registradas; não representa o estoque físico atual.
- Entradas são manuais. Registrar compras não altera a despensa automaticamente.
- Esta fundação não registra consumo, retirada, ajuste, vencimento, lote ou localização de produtos.
- A consulta mostra entradas e quantidades da família autenticada; não há edição ou exclusão de entradas.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Registrar entrada na despensa (Priority: P1)

Como pessoa autenticada, quero registrar a quantidade recebida de um produto para manter o total de quantidades recebidas registrado para minha família.

**Why this priority**: Uma entrada válida inicia o controle de estoque e fornece o histórico de movimentações previsto para a fundação.

**Independent Test**: Selecionar um produto do catálogo familiar, registrar uma quantidade positiva e confirmar que a entrada aparece no histórico e altera o total registrado de quantidades recebidas.

**Acceptance Scenarios**:

1. **Given** uma conta autenticada com família e produtos cadastrados, **When** a pessoa registrar uma entrada válida, **Then** o sistema preservará a entrada e atualizará o total registrado de quantidades recebidas para o produto.
2. **Given** produtos homônimos no catálogo familiar, **When** a pessoa selecionar um produto, **Then** conseguirá distingui-lo por sua identificação, categoria e unidade.
3. **Given** uma quantidade ausente, zero, negativa, inválida ou acima do limite definido para quantidade na Feature 014, **When** a pessoa tentar registrar a entrada, **Then** o sistema rejeitará a operação sem alterar a despensa.
4. **Given** uma conta sem autenticação ou sem família, ou um produto que não pertence à família atual, **When** a pessoa tentar registrar uma entrada, **Then** o sistema rejeitará a operação sem expor dados de outra família.
5. **Given** um formulário preenchido, **When** a pessoa cancelar antes de confirmar, **Then** nenhuma entrada será registrada.
6. **Given** um catálogo sem produtos, **When** a pessoa iniciar uma entrada, **Then** será informada de que precisa cadastrar um produto; uma falha ao consultar o catálogo será apresentada como falha, não como catálogo vazio.

### User Story 2 - Consultar quantidades recebidas registradas (Priority: P1)

Como pessoa autenticada, quero consultar os produtos da despensa e o total das quantidades recebidas registradas para saber o que minha família informou que recebeu.

**Why this priority**: O total das quantidades recebidas registradas é o resultado central desta fundação.

**Independent Test**: Registrar uma ou mais entradas para produtos e consultar a lista da família, verificando os totais somados e suas unidades.

**Acceptance Scenarios**:

1. **Given** uma ou mais entradas para um produto, **When** a pessoa consultar a despensa, **Then** verá o produto uma vez com o total exato das quantidades recebidas registradas e a unidade cadastrada, identificado como total registrado e não como estoque físico atual.
2. **Given** uma família sem entradas, **When** a pessoa consultar a despensa, **Then** verá uma indicação de lista vazia; se a consulta falhar, verá uma indicação de falha distinta.
3. **Given** entradas pertencentes a famílias diferentes, **When** cada família consultar sua despensa, **Then** verá somente seus produtos e quantidades.

### User Story 3 - Consultar histórico de entradas (Priority: P2)

Como pessoa autenticada, quero consultar as entradas registradas para entender como a quantidade de cada produto foi formada.

**Why this priority**: O histórico dá transparência ao total de quantidades recebidas registradas e atende ao histórico de entrada definido no roadmap.

**Independent Test**: Registrar várias entradas do mesmo produto e confirmar que cada entrada permanece individual no histórico, enquanto o total registrado corresponde à soma.

**Acceptance Scenarios**:

1. **Given** várias entradas, inclusive repetidas para o mesmo produto, **When** a pessoa consultar o histórico, **Then** cada entrada aparecerá separadamente com produto, identificação, quantidade, unidade e data de registro.
2. **Given** entradas de produtos homônimos, **When** a pessoa consultar o histórico, **Then** conseguirá distinguir os produtos por suas identificações.
3. **Given** uma conta não autenticada ou sem família, **When** tentar consultar o histórico, **Then** o sistema rejeitará o acesso sem divulgar dados de outra família.

### Edge Cases

- Quantidades fracionárias seguem os limites, a precisão e as regras de entrada definidos para quantidade na Feature 014.
- Uma nova entrada para um produto já presente aumenta o total de quantidades recebidas registradas sem substituir nem deduplicar entradas anteriores.
- Produtos da família que ainda não têm entradas não são apresentados como itens com quantidades recebidas registradas.
- Falhas de carregamento do catálogo, da despensa ou do histórico não são apresentadas como listas vazias.
- A feature não altera compras nem a lista de compras; não há lançamento automático de estoque.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema DEVE permitir registrar manualmente uma entrada para um produto do catálogo da família atual, com quantidade positiva e data de registro.
- **FR-002**: O sistema DEVE validar a quantidade conforme os limites e a precisão definidos para quantidade na Feature 014, sem arredondamento.
- **FR-003**: O sistema DEVE somar as quantidades das entradas de cada produto e apresentar uma única quantidade total recebida registrada por produto, preservando cada entrada individualmente e sem afirmar que o total corresponde ao estoque físico atual.
- **FR-004**: O sistema DEVE permitir consultar o histórico de entradas da família, apresentando produto, identificação, quantidade, unidade e data de cada registro.
- **FR-005**: Registro e consulta DEVEM exigir autenticação e família associada; a família DEVE ser determinada pela sessão. Produtos de outra família não podem ser registrados nem seus dados expostos.
- **FR-006**: A interface DEVE distinguir despensa ou catálogo vazios de falhas de consulta e informar quando não houver produto disponível para registrar uma entrada.
- **FR-007**: A interface DEVE permitir cancelar uma entrada antes da confirmação sem persistir alterações.
- **FR-008**: Esta feature NÃO DEVE alterar compras ou lista de compras, nem implementar saídas, consumo, ajuste de estoque, vencimentos, lotes, edição, exclusão, alertas ou automação.

### Key Entities

- **Entrada de despensa**: Registro individual de um produto recebido pela família, contendo quantidade e data de registro.
- **Total de quantidades recebidas registradas**: Soma das quantidades de todas as entradas do mesmo produto na família; não representa o estoque físico atual.
- **Produto**: Registro existente do catálogo familiar, cuja unidade e identidade são preservadas na despensa.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Em 100% dos registros válidos, a entrada é recuperável no histórico e sua quantidade é incluída exatamente uma vez no total de quantidades recebidas registradas.
- **SC-002**: Em 100% das consultas testadas, cada família vê somente produtos, entradas e totais registrados associados à sua própria família.
- **SC-003**: Em 100% dos cenários testados, lista vazia e falha de consulta são apresentadas como estados distintos.
- **SC-004**: Em 100% das entradas inválidas ou canceladas, o total registrado de quantidades recebidas e o histórico permanecem inalterados.

## Assumptions

- As Features 002, 003, 011 e 014 fornecem autenticação, família, catálogo e as regras de quantidade reutilizadas nesta feature.
- A pessoa autenticada registra manualmente cada recebimento; não há integração automática com compras nesta fundação.
- A quantidade informada usa a unidade do produto e as regras de quantidade já estabelecidas na Feature 014.
- Nenhum movimento de saída ou consumo será registrado nesta etapa do roadmap.
