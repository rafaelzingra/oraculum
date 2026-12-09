# Feature Specification: Purchase Registration

**Feature Branch**: `spec/014-purchase-registration`

**Created**: 2026-12-08

**Status**: Draft

**Input**: Feature 014 do Product Vision: registro manual de compras, quantidade, preço e mercado.

## Contexto e Limites

Uma pessoa autenticada poderá registrar uma compra realizada pela família, associando-a a um estabelecimento e a um ou mais produtos do catálogo familiar. Poderá consultar os registros e seus itens posteriormente.

### Decisões de Escopo

- Cada compra tem data informada pela pessoa, um estabelecimento da família e ao menos um item. A data é uma data de calendário válida entre 01/01/0001 e 31/12/9999, sem horário; datas passadas ou futuras são aceitas.
- Cada item identifica um produto do catálogo da família, quantidade adquirida na unidade cadastrada para o produto e preço por unidade dessa mesma medida, em reais (BRL). Não há conversão de unidades.
- Quantidade é maior que zero, com até três casas decimais e máximo inclusivo de 999999,999. Preço unitário é zero ou maior, com até duas casas decimais e máximo inclusivo de 999999,99. Valores fora desses limites são rejeitados, sem arredondamento.
- A entrada na interface aceita apenas dígitos de `0` a `9` e, opcionalmente, uma vírgula decimal, com dígitos dos dois lados. Não aceita ponto, separador de milhar, sinal, expoente ou casas decimais excedentes, mesmo que sejam zeros. Espaços comuns (U+0020) nas extremidades são ignorados. Assim, `1,5` é válido em ambos os campos; `1.000` e `1.000,00` são inválidos.
- O mesmo produto pode aparecer em mais de um item da compra, inclusive com preços diferentes. A seleção apresenta nome e identificação completa e estável de cada produto e estabelecimento; produtos também apresentam categoria e unidade. Homônimos permanecem distintos.
- Cadastro e consulta são o escopo desta fundação. Não há edição, exclusão, cadastro de produtos ou estabelecimentos durante a compra, descontos, pagamento ou cálculo de total.
- Registrar uma compra não altera a lista de compras nem a despensa. Histórico por mercado, histórico de preços, análises e OCR permanecem nas features posteriores.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Registrar compra manual (Priority: P1)

Como pessoa autenticada, quero registrar uma compra com estabelecimento, data e produtos, quantidades e preços unitários para guardar o que minha família comprou.

**Why this priority**: O registro manual é a capacidade central da feature.

**Independent Test**: Selecionar estabelecimento e produtos da família, informar data e itens válidos, confirmar e consultar a compra registrada com seus dados.

**Acceptance Scenarios**:

1. **Given** uma conta autenticada com família e cadastros disponíveis, **When** a pessoa confirmar uma compra válida com um ou mais itens, **Then** a compra e todos os itens serão registrados juntos para a família.
2. **Given** produtos ou estabelecimentos com nomes iguais, **When** a pessoa fizer sua seleção, **Then** conseguirá distinguir e selecionar o registro pretendido por sua identificação própria.
3. **Given** data inválida ou ausente, estabelecimento ausente, nenhum item, produto ausente ou quantidade ou preço inválidos, **When** a pessoa tentar confirmar, **Then** a compra será rejeitada sem registrar compra ou itens parciais.
4. **Given** um formulário preenchido, **When** a pessoa cancelar antes da confirmação, **Then** nenhum registro será criado.
5. **Given** catálogo ou cadastro de estabelecimentos vazio, **When** a pessoa iniciar uma compra, **Then** será informada da dependência ausente e não poderá confirmar; falha na consulta desses cadastros será informada como falha, não como vazio.
6. **Given** uma conta sem autenticação ou sem família, ou uma tentativa de informar outra família, produto ou estabelecimento alheio, **When** a compra for enviada, **Then** será rejeitada sem criar registros ou divulgar dados da outra família; referências inexistentes e alheias terão rejeição indistinguível.
7. **Given** uma compra com o mesmo produto em mais de um item, **When** for confirmada, **Then** todos os itens e seus respectivos valores serão preservados separadamente.

### User Story 2 - Consultar compras da família (Priority: P1)

Como pessoa autenticada, quero consultar as compras registradas e seus itens para recuperar os dados informados pela minha família.

**Why this priority**: O registro precisa ser recuperável e compreensível.

**Independent Test**: Registrar compras em duas famílias e consultar cada uma, verificando os dados, identidades e isolamento.

**Acceptance Scenarios**:

1. **Given** uma compra confirmada, **When** a pessoa consultar as compras da família, **Then** verá sua identificação própria, data, nome e identificação do estabelecimento e cada item com nome e identificação do produto, unidade, quantidade e preço unitário registrados.
2. **Given** compras com os mesmos dados, **When** a pessoa consultar os registros, **Then** verá compras distintas com identificações próprias e estáveis.
3. **Given** uma família sem compras, **When** a pessoa consultar, **Then** verá uma indicação de lista vazia; se a consulta falhar, verá uma indicação de falha distinta.
4. **Given** uma conta não autenticada, sem família ou uma tentativa de acessar compra de outra família, **When** a consulta ocorrer, **Then** será rejeitada sem divulgar dados alheios.

### Resultado do Registro

1. **Given** confirmação de persistência com identificação própria e todos os dados da compra correspondentes ao envio, **When** a interface validar a resposta, **Then** informará sucesso e apresentará a compra confirmada; uma resposta incompleta ou divergente não confirma sucesso. A comparação inclui data, estabelecimento, quantidade de itens e correspondência de todos os itens, inclusive repetidos, considerando quantidades e preços por valor decimal, não pela formatação.
2. **Given** rejeição confirmada, **When** a interface receber a resposta, **Then** informará que a compra não foi criada.
3. **Given** resposta ausente, interrompida ou inválida, **When** o resultado não puder ser comprovado, **Then** a interface informará resultado desconhecido, sem afirmar sucesso ou rejeição.
4. **Given** resultado desconhecido, **When** a interface consultar novamente as compras, **Then** apresentará o estado observado sem repetir automaticamente o registro nem presumir que a consulta prove o resultado original.
5. **Given** resultado desconhecido e falha da consulta de recuperação, **When** a interface apresentar a situação, **Then** informará que o resultado permanece desconhecido e solicitará nova autenticação se ela tiver expirado.
6. **Given** resultado desconhecido, **When** a pessoa decidir enviar novamente, **Then** a interface permitirá a ação com aviso de que pode criar outra compra.
7. **Given** um envio ou consulta de recuperação em andamento, **When** a pessoa tentar confirmar novamente, **Then** a interface impedirá outro envio até o término da operação pendente.

### Edge Cases

- Quantidades fracionárias são aceitas em todas as unidades cadastradas, inclusive unidade; preço zero é permitido.
- Os máximos inclusivos são válidos; quantidade zero, valores acima do máximo, casas decimais excedentes e entradas como `1.000` são inválidos.
- As datas 01/01/0001 e 31/12/9999 são válidas; ano zero, datas fora do intervalo e datas de calendário inexistentes são inválidas.
- Duas compras com data, estabelecimento e itens iguais não são deduplicadas. Uma compra semelhante observada após perda de resposta não comprova o resultado anterior.
- Falha durante a gravação não pode deixar uma compra ou itens parcialmente registrados.
- Consultas de produtos, estabelecimentos e compras indisponíveis não são apresentadas como listas vazias.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema DEVE permitir registrar manualmente uma compra da família atual com data válida, um estabelecimento e um ou mais itens, conforme as decisões de escopo.
- **FR-002**: Cada item DEVE referenciar um produto da família e preservar quantidade e preço unitário válidos conforme as decisões de escopo; o mesmo produto PODE aparecer em itens distintos.
- **FR-003**: O estabelecimento e os produtos DEVEM existir na família atual; a interface DEVE permitir distinguir registros homônimos por identificação própria.
- **FR-004**: O sistema DEVE rejeitar a compra inteira em caso de dados ausentes, inválidos ou referências indisponíveis, sem criar registros parciais. O cancelamento antes da confirmação NÃO DEVE criar registros.
- **FR-005**: O sistema DEVE permitir consultar compras e itens da família atual, apresentando identificação estável da compra e os dados descritos na User Story 2, sem deduplicação.
- **FR-006**: Registro e consulta DEVEM exigir autenticação e família associada; a família DEVE ser determinada pela sessão. Solicitações que informem família de destino DEVEM ser rejeitadas sem revelar se ela existe; referências inexistentes ou de outra família DEVEM receber o mesmo status, código e corpo públicos, sem divulgação de dados alheios.
- **FR-007**: A interface DEVE distinguir listas vazias de falhas de consulta e indicar quando faltar produto ou estabelecimento necessário ao registro.
- **FR-008**: A interface DEVE distinguir confirmação, rejeição confirmada e resultado desconhecido; após resultado desconhecido, DEVE consultar as compras sem repetir a operação, não inferir o resultado original e avisar sobre possível duplicação antes de novo envio manual.
- **FR-009**: Se a recuperação falhar, a interface DEVE informar que o resultado permanece desconhecido; se a autenticação expirar, DEVE solicitar nova autenticação.
- **FR-010**: Esta feature NÃO DEVE alterar lista de compras ou despensa nem implementar edição, exclusão, descontos, pagamento, total, OCR, histórico por mercado, histórico de preços ou análises.

### Key Entities

- **Compra**: Registro com identificação própria, data e estabelecimento, pertencente à família, com um ou mais itens.
- **Item de compra**: Produto da família, quantidade na unidade cadastrada e preço unitário em reais; pertence a uma compra.
- **Produto e estabelecimento**: Registros existentes da mesma família, selecionados por identidade própria.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Nos cenários 1 e 7 da US1 e 1 da US2, 100% dos dados confirmados são recuperados em consulta posterior.
- **SC-002**: Nos cenários 3 e 4 da US1 e de falha de gravação dos Edge Cases, não há compra nem itens parciais.
- **SC-003**: Nos cenários 6 da US1 e 4 da US2, as operações são rejeitadas sem divulgar dados alheios; referências inexistentes e alheias recebem status, código e corpo públicos iguais.
- **SC-004**: Nos cenários 2 e 7 da US1 e 2 da US2, as identidades próprias e itens são preservados sem deduplicação em consultas posteriores.
- **SC-005**: Nos cenários 1 a 7 de Resultado do Registro, a interface distingue confirmação, rejeição e incerteza, impede envios sobrepostos, não afirma resultado não comprovado e avisa sobre possível duplicação em novo envio manual.
- **SC-006**: Nos cenários 5 da US1 e 3 da US2, falhas são distintas de listas vazias. Após o cenário 1 da US1, a lista de compras e a despensa permanecem inalteradas.

## Assumptions

- As Features 002, 003, 011 e 013 fornecem autenticação, família, catálogo e estabelecimentos.
- A consulta de produtos fornece identificações próprias conforme o contrato de GET da [Solutions da Feature 011](../011-product-catalog-foundation/solutions.md); a interface desta feature deverá apresentá-las na seleção, inclusive para produtos idênticos.
- A moeda desta fundação é o real brasileiro; múltiplas moedas e conversões não fazem parte do escopo.
- A data e o preço unitário são informados pela pessoa, inclusive para compras anteriores; não há importação de cupons.
