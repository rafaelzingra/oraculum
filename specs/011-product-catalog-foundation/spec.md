# Feature Specification: Product Catalog Foundation

**Feature Branch**: `spec/011-product-catalog-foundation`

**Created**: 2026-12-06

**Status**: Draft

**Input**: Feature 011 do Product Vision: cadastro de produtos, categorias e unidades de medida.

## Contexto e Limites

Esta feature estabelece um catálogo de produtos para a família atual. Uma pessoa autenticada poderá cadastrar produtos com nome, categoria e unidade de medida e consultar os registros da própria família.

O catálogo descreve produtos, mas não representa quantidades disponíveis, necessidades de compra, preços ou compras realizadas. Essas capacidades pertencem a features posteriores.

### Decisões de Escopo

- Esta fundação inclui somente cadastro e consulta de produtos. Correção de um produto após o cadastro, edição e exclusão permanecem intencionalmente fora do escopo; um registro incorreto não poderá ser alterado ou removido por esta feature.
- A categoria é um texto informado diretamente no produto, sem catálogo ou entidade própria. Agrupamento, normalização além da remoção de espaços externos, deduplicação e seleção de categorias existentes ficam fora do escopo.
- As unidades disponíveis permanecem restritas a unidade, grama, quilograma, mililitro e litro. Tipos de embalagem ou agrupamento, como pacote, caixa, garrafa, lata e dúzia, não fazem parte desta feature.
- É intencional permitir produtos com mesmo nome, categoria e unidade como registros distintos; a consulta não presume unicidade nem elimina duplicatas.
- Permanecem os limites de 2 a 50 caracteres para nome e categoria após a remoção dos espaços externos, adotados por simplicidade para esta fundação.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Cadastrar produtos da família (Priority: P1)

Como pessoa usuária autenticada, quero cadastrar um produto com nome, categoria e unidade de medida para organizar os produtos usados pela minha família.

**Why this priority**: O cadastro é a base necessária para que a família forme seu catálogo.

**Independent Test**: Autenticar uma conta com família, cadastrar um produto válido e consultar novamente o catálogo, confirmando que os dados foram preservados.

**Acceptance Scenarios**:

1. **Given** uma pessoa autenticada com família, **When** ela informar nome e categoria válidos, escolher uma unidade disponível e confirmar o cadastro, **Then** o produto será criado para sua família com os dados informados.
2. **Given** um cadastro com nome ou categoria ausente, vazio, composto apenas por espaços ou fora dos limites definidos, **When** a pessoa tentar salvar, **Then** o cadastro será rejeitado sem criar um produto.
3. **Given** um cadastro sem unidade ou com unidade não disponível, **When** a pessoa tentar salvar, **Then** o cadastro será rejeitado sem criar um produto.
4. **Given** um formulário de cadastro, **When** a pessoa cancelar antes de confirmar, **Then** nenhum produto será criado.
5. **Given** uma pessoa não autenticada ou uma conta sem família, **When** ela tentar cadastrar um produto, **Then** a operação será rejeitada sem criar um produto.
6. **Given** uma pessoa autenticada em uma família, **When** ela tentar cadastrar um produto para outra família, **Then** a operação será rejeitada sem criar produto nem divulgar dados dessa família.

### User Story 2 - Consultar o catálogo atual (Priority: P1)

Como pessoa usuária autenticada, quero consultar os produtos da minha família com suas categorias e unidades para identificar o que já foi cadastrado.

**Why this priority**: Os registros precisam ser recuperáveis e compreensíveis para ter utilidade.

**Independent Test**: Cadastrar produtos para duas famílias e consultar cada catálogo, confirmando os dados persistidos e o isolamento entre famílias.

**Acceptance Scenarios**:

1. **Given** produtos cadastrados para a família atual, **When** a pessoa consultar o catálogo, **Then** verá o nome, a categoria e a unidade de cada produto dessa família.
2. **Given** uma família sem produtos, **When** a pessoa consultar o catálogo, **Then** verá uma indicação explícita de catálogo vazio.
3. **Given** duas famílias distintas, **When** uma pessoa consultar seu catálogo, **Then** não verá nem poderá consultar os produtos da outra família.
4. **Given** uma falha de consulta, **When** o catálogo não puder ser recuperado, **Then** a interface informará a falha sem apresentar a situação como catálogo vazio.
5. **Given** uma pessoa não autenticada ou uma conta sem família, **When** ela tentar consultar o catálogo, **Then** a operação será rejeitada sem divulgar produtos.
6. **Given** dois produtos da mesma família com nome, categoria e unidade iguais, **When** a pessoa consultar o catálogo, **Then** ambos serão apresentados como registros distintos, sem deduplicação.

### User Story 3 - Classificar produtos e informar unidades (Priority: P2)

Como pessoa usuária autenticada, quero informar uma categoria e selecionar uma unidade de medida para cada produto, para entender como ele é classificado e medido.

**Why this priority**: Categoria e unidade tornam o cadastro útil para organização e para etapas futuras, sem antecipar operações de compras ou estoque.

**Independent Test**: Cadastrar produtos com categorias iguais ou diferentes e com unidades distintas; consultar o catálogo e confirmar a classificação e a unidade de cada registro.

**Acceptance Scenarios**:

1. **Given** o formulário de produto, **When** a pessoa preencher uma categoria válida, **Then** a categoria informada será apresentada junto ao produto após o cadastro.
2. **Given** o formulário de produto, **When** a pessoa consultar as unidades disponíveis, **Then** poderá escolher entre unidade, grama, quilograma, mililitro e litro.
3. **Given** dois produtos que usam a mesma categoria ou o mesmo nome, **When** forem cadastrados, **Then** ambos poderão existir como registros distintos com seus próprios dados.
4. **Given** uma unidade selecionada, **When** o produto for consultado novamente, **Then** a mesma unidade será apresentada, sem exigir quantidade ou conversão.

### Resultado do Cadastro

1. **Given** um cadastro cuja persistência foi confirmada, **When** a interface receber confirmação válida, **Then** informará sucesso e apresentará o produto confirmado.
2. **Given** um cadastro cuja rejeição foi confirmada, **When** a interface receber a confirmação, **Then** informará que o produto não foi criado, sem apresentar sucesso.
3. **Given** um cadastro cujo resultado não pôde ser confirmado, **When** a interface não receber confirmação de sucesso nem de rejeição, **Then** informará que o resultado é desconhecido, sem afirmar que o produto foi ou não criado.
4. **Given** um resultado desconhecido, **When** a interface consultar novamente o catálogo, **Then** apresentará o estado atual se a consulta tiver sucesso, sem presumir que esse estado comprove o resultado original.
5. **Given** um resultado desconhecido e uma nova consulta que também falhe, **When** a interface apresentar a situação, **Then** informará que o estado atual permanece desconhecido e não repetirá automaticamente o cadastro.
6. **Given** perda de autenticação durante a recuperação após resultado desconhecido, **When** o catálogo não puder ser consultado, **Then** a interface solicitará nova autenticação sem afirmar o resultado do cadastro anterior.

### Edge Cases

- Espaços externos de nomes e categorias são removidos antes da validação; espaços internos e capitalização são preservados.
- Nome e categoria aceitam de 2 a 50 caracteres após a remoção dos espaços externos.
- Produtos com mesmo nome, categoria e unidade podem coexistir; cada cadastro representa um registro distinto, inclusive na consulta.
- Uma categoria informada em um produto pode ser reutilizada em outros; esta feature não exige um cadastro separado de categorias.
- Famílias diferentes podem cadastrar produtos com os mesmos dados sem compartilhá-los.
- Um resultado desconhecido não é prova de falha e não autoriza repetir o cadastro automaticamente.
- Uma operação não deve produzir cadastro parcial; perda de resposta ou falha de consulta não deve ser apresentada como sucesso confirmado.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema DEVE permitir que uma pessoa autenticada com família cadastre um produto para a família atual.
- **FR-002**: O cadastro DEVE exigir nome, categoria e unidade de medida; nome e categoria DEVEM conter de 2 a 50 caracteres após remoção dos espaços externos.
- **FR-003**: O sistema DEVE permitir selecionar somente as unidades unidade, grama, quilograma, mililitro e litro; unidade ausente ou fora dessa relação DEVE ser rejeitada.
- **FR-004**: O sistema DEVE preservar nome, categoria e unidade do produto e apresentá-los em consultas posteriores.
- **FR-005**: O sistema DEVE permitir produtos com nomes, categorias ou unidades iguais, inclusive com os três valores iguais, mantendo cada produto como registro distinto.
- **FR-006**: O sistema DEVE permitir consultar os produtos da família atual sem presumir unicidade ou deduplicar registros e indicar explicitamente quando seu catálogo estiver vazio.
- **FR-007**: A interface DEVE permitir cancelar o cadastro antes da confirmação sem criar produto.
- **FR-008**: Consultas e cadastros DEVEM exigir autenticação e uma família associada; os dados DEVEM pertencer à família atual.
- **FR-009**: O sistema NÃO DEVE divulgar, consultar ou alterar produtos de outra família em resposta a uma solicitação da família atual.
- **FR-010**: O sistema DEVE rejeitar dados inválidos sem criar produto e NÃO DEVE criar um registro parcial em caso de falha.
- **FR-011**: A interface DEVE distinguir sucesso confirmado, rejeição confirmada e resultado desconhecido, sem apresentar resultado conclusivo quando ele não puder ser comprovado.
- **FR-012**: Após resultado desconhecido, a interface DEVE consultar novamente o catálogo sem repetir automaticamente o cadastro; DEVE apresentar o estado observado sem inferir o resultado original ou informar que o estado permanece desconhecido se a consulta falhar.
- **FR-013**: Uma falha de consulta NÃO DEVE ser apresentada como catálogo vazio; se a autenticação expirar, a interface DEVE solicitar nova autenticação sem inferir o resultado de operação anterior.
- **FR-014**: A feature NÃO DEVE introduzir lista de compras, registro de compras, preços, estoque, mercados, leitura de cupom, integrações externas ou recomendações.
- **FR-015**: A categoria DEVE ser informada como texto no produto, sem catálogo ou entidade própria. A feature NÃO DEVE oferecer agrupamento, normalização além da remoção de espaços externos, deduplicação ou seleção de categorias existentes.

### Key Entities

- **Produto**: Registro pertencente a uma família, com identidade própria, nome, categoria e unidade de medida.
- **Categoria**: Texto de classificação informado no cadastro de um produto, sem entidade própria; pode ser utilizado por mais de um produto da mesma família.
- **Unidade de medida**: Unidade escolhida entre as opções oferecidas para descrever como o produto é medido; não representa uma quantidade.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Em 100% dos cenários de cadastro válido avaliados, nome, categoria e unidade são recuperados corretamente em nova consulta da família.
- **SC-002**: Em 100% dos cenários avaliados de dados inválidos ou cancelamento, nenhum produto é criado.
- **SC-003**: Em 100% das tentativas avaliadas sem autenticação, sem família ou de cadastro para outra família, a operação é rejeitada; consultas não divulgam dados de outra família.
- **SC-004**: Em 100% dos cenários avaliados de produtos com nome, categoria e unidade iguais, todos os registros criados permanecem distintos e são apresentados na consulta, sem deduplicação.
- **SC-005**: Em 100% dos cenários avaliados de sucesso confirmado, rejeição confirmada e resultado desconhecido, a interface apresenta o estado correspondente sem afirmar um resultado não comprovado.
- **SC-006**: Em 100% dos cenários avaliados de resultado desconhecido, não ocorre repetição automática e o catálogo é consultado novamente ou a interface informa que o estado permanece desconhecido.
- **SC-007**: Em 100% dos cenários avaliados, falha de consulta é distinguida de catálogo vazio.

## Assumptions

- As fundações existentes de autenticação e família fornecem a conta autenticada e sua família atual.
- Categorias são informadas como parte do produto; criação, edição ou exclusão de um catálogo separado de categorias não fazem parte desta fundação.
- A relação inicial de unidades é limitada às cinco opções descritas nesta Spec; cadastro de novas unidades e conversões ficam fora do escopo.
- Nome e categoria usam os limites de 2 a 50 caracteres adotados nos cadastros familiares existentes.
- Edição e exclusão de produtos não fazem parte desta fundação; o escopo contempla cadastro e consulta.
- Identificação por código de barras, marcas, fotos, importação e compartilhamento de catálogo não fazem parte desta feature.
