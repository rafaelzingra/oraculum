# Feature Specification: Market History

**Feature Branch**: `spec/016-market-history`

**Created**: 2026-12-09

**Status**: Draft

**Input**: Feature 016 do Product Vision: histórico por mercado, último mercado utilizado e evolução de compras por estabelecimento.

## Contexto e Limites

Uma pessoa autenticada poderá consultar as compras já registradas pela família organizadas pelos estabelecimentos associados. O histórico permitirá acompanhar a sequência de compras em cada estabelecimento e identificar o estabelecimento associado à data de compra mais recente.

### Decisões de Escopo

- O histórico usa somente compras e estabelecimentos já registrados nas Features 013 e 014. Esta feature não cria nem modifica compras ou estabelecimentos.
- Cada compra permanece um registro independente, mesmo que outra compra tenha a mesma data, estabelecimento e itens.
- A evolução por estabelecimento é apresentada como sequência cronológica das compras registradas, com a data, os produtos, as quantidades e os preços unitários já registrados. Não inclui gráficos, projeções, totais gastos, frequência comparativa ou análise de preços.
- O último estabelecimento utilizado é determinado pela maior data de compra registrada na família. Se compras de estabelecimentos distintos tiverem a mesma maior data, todos são apresentados como igualmente recentes; não se presume uma ordem que os dados não informam.
- As datas válidas aceitas pela Feature 014, inclusive datas futuras, são consideradas conforme registradas. A data da compra não é interpretada como horário de criação ou prova de quando o registro foi inserido.
- Estabelecimentos sem compras podem ser consultados e devem apresentar um histórico vazio. Uma família sem compras deve ter um estado vazio distinto de falha de consulta.
- A consulta é limitada à família autenticada. Identificações próprias são exibidas para distinguir estabelecimentos e compras com dados semelhantes.
- A feature é somente de consulta. Alteração de compras, lista de compras, despensa ou estabelecimentos permanece fora do escopo.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Consultar histórico por estabelecimento (Priority: P1)

Como pessoa autenticada, quero consultar as compras agrupadas por estabelecimento para acompanhar o histórico de compras da minha família em cada mercado.

**Why this priority**: O histórico organizado por estabelecimento é a capacidade central da Feature 016 e permite compreender a sequência de compras já registradas.

**Independent Test**: Registrar compras em dois estabelecimentos da mesma família e consultar cada histórico, verificando associação, dados das compras e isolamento.

**Acceptance Scenarios**:

1. **Given** compras registradas em estabelecimentos da família atual, **When** a pessoa consultar o histórico por estabelecimento, **Then** cada compra aparecerá no estabelecimento a que foi associada, com data e seus itens registrados.
2. **Given** compras com produtos repetidos ou dados de compra iguais, **When** a pessoa consultar o histórico, **Then** cada compra e cada item permanecerão identificáveis e separados.
3. **Given** estabelecimentos homônimos, **When** a pessoa consultar ou selecionar um histórico, **Then** conseguirá distinguir os estabelecimentos por suas identificações próprias.
4. **Given** várias compras do mesmo estabelecimento em datas diferentes, **When** a pessoa consultar seu histórico, **Then** as compras serão apresentadas da data mais recente para a mais antiga.
5. **Given** compras do mesmo estabelecimento na mesma data, **When** a pessoa consultar seu histórico, **Then** todas permanecerão visíveis, sem afirmar uma ordem temporal que não esteja registrada.
6. **Given** um estabelecimento sem compras, **When** a pessoa consultar seu histórico, **Then** verá uma indicação explícita de que não há compras registradas para ele.
7. **Given** uma família sem compras, **When** a pessoa consultar o histórico, **Then** verá um estado vazio; se a consulta falhar, verá uma indicação de falha distinta.

### User Story 2 - Identificar o estabelecimento mais recentemente utilizado (Priority: P1)

Como pessoa autenticada, quero identificar o estabelecimento associado à compra com a data mais recente para saber onde minha família registrou sua compra mais recente.

**Why this priority**: O último mercado utilizado é um resultado explícito da Feature 016 no Product Vision.

**Independent Test**: Registrar compras em diferentes datas e estabelecimentos e verificar que o resultado corresponde à maior data registrada, incluindo empate e ausência de compras.

**Acceptance Scenarios**:

1. **Given** compras da família em datas diferentes, **When** a pessoa consultar o histórico, **Then** o estabelecimento associado à maior data de compra será identificado como o mais recentemente utilizado.
2. **Given** compras de estabelecimentos distintos na mesma maior data, **When** a pessoa consultar o último estabelecimento utilizado, **Then** todos os estabelecimentos empatados serão apresentados como igualmente recentes, sem escolher um arbitrariamente.
3. **Given** uma família sem compras registradas, **When** a pessoa consultar o último estabelecimento utilizado, **Then** o sistema informará que ainda não há um estabelecimento recente a apresentar.
4. **Given** uma pessoa não autenticada, sem família ou pertencente a outra família, **When** tentar consultar o histórico, **Then** o acesso será rejeitado sem divulgar compras ou estabelecimentos de outra família.

### Edge Cases

- Compras com a mesma data em estabelecimentos diferentes empatam para o resultado de mais recente, pois a data registrada não contém horário.
- Datas futuras aceitas pela Feature 014 participam da ordenação pela data registrada e podem ser consideradas a maior data; a interface não deve sugerir que essa data comprova quando o registro foi criado.
- Compras ou itens repetidos não são deduplicados.
- Estabelecimentos sem compras, família sem compras e falha de consulta são estados distintos.
- Um identificador ou filtro informado pelo cliente não pode ampliar a consulta para outra família.
- Consultar o histórico não deve produzir gravações nem movimentações em compras, lista de compras ou despensa.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema DEVE permitir que uma pessoa autenticada com família consulte as compras registradas para os estabelecimentos dessa família.
- **FR-002**: O histórico DEVE associar cada compra ao estabelecimento registrado na compra e apresentar, no mínimo, a identificação própria e o nome do estabelecimento, a identificação e a data da compra e os itens registrados com identificação do produto, nome, unidade, quantidade e preço unitário.
- **FR-003**: O histórico DEVE preservar compras e itens repetidos como registros separados e permitir distinguir estabelecimentos homônimos por identificação própria.
- **FR-004**: As compras de cada estabelecimento DEVEM ser apresentadas por data de compra decrescente. Compras com a mesma data DEVEM permanecer distintas, sem afirmar uma ordenação temporal entre elas.
- **FR-005**: O sistema DEVE identificar como mais recentemente utilizado o estabelecimento ou os estabelecimentos associados à maior data de compra registrada para a família. Todos os estabelecimentos empatados nessa data DEVEM ser apresentados sem desempate arbitrário.
- **FR-006**: O sistema DEVE permitir consultar um estabelecimento da família sem compras e DEVE informar quando a família ainda não possui compras; falhas de consulta DEVEM ser apresentadas como falhas, não como resultados vazios.
- **FR-007**: A consulta DEVE exigir autenticação e família associada; a família DEVE ser determinada pela sessão autenticada e nenhuma compra ou estabelecimento de outra família pode ser divulgado.
- **FR-008**: A interface DEVE permitir distinguir as compras e os estabelecimentos apresentados por suas identificações próprias, inclusive quando nomes, datas ou itens forem iguais.
- **FR-009**: Esta feature DEVE ser somente de consulta e NÃO DEVE criar, editar ou excluir compras ou estabelecimentos, alterar lista de compras ou despensa, calcular gastos agregados, comparar preços, criar tendências analíticas ou registrar movimentações de estoque.

### Key Entities

- **Compra**: Registro existente da Feature 014, associado a uma família e a um estabelecimento, contendo data e itens registrados.
- **Item de compra**: Registro existente associado à compra e a um produto, contendo unidade, quantidade e preço unitário conforme registrado.
- **Estabelecimento**: Registro existente da Feature 013, pertencente a uma família e identificado individualmente, mesmo quando possui nome igual a outro.
- **Família**: Boundary de segurança e propriedade dos estabelecimentos e compras consultados.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Em 100% dos cenários testados, cada compra exibida pertence à família autenticada e está associada ao mesmo estabelecimento registrado na compra.
- **SC-002**: Em 100% dos cenários testados com compras e itens repetidos, todos permanecem distintos e recuperáveis no histórico.
- **SC-003**: Em 100% dos cenários testados, o estabelecimento mais recente corresponde à maior data de compra registrada; empates entre estabelecimentos são apresentados sem desempate arbitrário.
- **SC-004**: Em 100% dos cenários testados, estabelecimento sem compras, família sem compras e falha de consulta são apresentados de forma distinta.
- **SC-005**: Em 100% das tentativas de consulta sem autenticação, sem família ou com dados de outra família, o acesso é rejeitado sem divulgar registros alheios.
- **SC-006**: A consulta do histórico não altera compras, itens de compra, lista de compras ou despensa.

## Assumptions

- As Features 002, 003, 013 e 014 fornecem autenticação, família, estabelecimentos e compras com itens e datas de compra.
- A Feature 014 permite datas passadas ou futuras; a definição de mais recente usa a maior data registrada, sem inferir instante de criação.
- Quando a data mais recente é compartilhada por compras em estabelecimentos distintos, a interface apresenta o empate como tal, pois os registros não fornecem horário para ordenação.
- A sequência cronológica de compras por estabelecimento atende à evolução definida no Product Vision; análises de frequência, valor gasto e preço pertencem a outras features.
