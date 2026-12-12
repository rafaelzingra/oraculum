# Feature Specification: Catalog & Store Management

**Feature Branch**: `spec/019-catalog-store-management`

**Created**: 2026-12-12

**Status**: Approved (decisões do Grill incorporadas)

**Input**: Feature 019 do Product Vision: editar e excluir produtos e mercados, e escolher a categoria do produto de uma lista padronizada de categorias de supermercado.

## Contexto e Limites

Hoje um produto (Feature 011) tem nome, categoria em texto livre e unidade, e um mercado (Feature 013) tem só o nome. Nenhum dos dois pode ser corrigido ou excluído depois de cadastrado. A categoria em texto livre gera variações do mesmo grupo ("Limpeza", "limpeza", "Produtos de limpeza"), o que impede agrupar gastos. Esta feature permite corrigir e excluir produtos e mercados e troca a categoria livre por uma lista fixa.

### Decisões de Escopo

- **Mesmas regras de validação da criação.** Editar um produto ou mercado segue as regras de nome e unidade da 011 e da 013. Nomes repetidos continuam permitidos, como na criação.
- **Categoria só da lista padronizada.** Criar ou editar um produto exige escolher uma categoria da lista, em todos os lugares onde um produto é criado: o catálogo (011) e a criação de produto na revisão do cupom (017). A lista tem 13 categorias, em inglês como o resto das telas (Grill Q1): Produce, Meat & Seafood, Dairy, Eggs & Deli, Bakery, Pantry Staples, Beverages, Frozen, Snacks & Sweets, Cleaning, Personal Care, Baby, Pet e Other.
- **Categorias que já existem** (Grill Q2). São convertidas automaticamente: quando o texto bate com uma categoria da lista, sem diferenciar maiúsculas e acentos, em inglês ou no equivalente em português do Grill Q1 (por exemplo, "limpeza" vira Cleaning e "hortifruti" vira Produce), o produto recebe essa categoria. O resto vai para Other, e a pessoa corrige pela edição (US1).
- **Excluir o que está em uso.** Um produto pode estar em compras registradas (014), na despensa (015), na lista de compras (012) e em associações de descrição do cupom (017). Um mercado pode estar em compras registradas. Excluir um produto usado em compra, despensa ou lista de compras, ou um mercado usado em compra, é recusado com uma mensagem que diz onde ele está em uso (Grill Q3). A associação de descrição do cupom não impede a exclusão: é removida junto com o produto. Como nada em uso é excluído, o histórico de compras não muda.
- **Trocar a unidade de um produto em uso.** A despensa guarda a quantidade na unidade do produto, e as compras já registradas guardam a unidade de cada item. A troca de unidade é recusada só quando o produto tem entradas na despensa (Grill Q4). Compras não impedem a troca, porque cada item de compra guarda a própria unidade.
- **O nome mostrado é o atual.** Compras, histórico de mercado, despensa e lista de compras mostram o nome e a categoria atuais do produto e do mercado. Uma correção vale também para o que já foi registrado.
- **Isolamento por família.** Só usuários da família editam ou excluem seus produtos e mercados, como nas features 011 e 013.
- Fora de escopo, como no Product Vision: categorias personalizadas pelo usuário, mescla de produtos duplicados, cadastro automático de produtos a partir do cupom (034), endereço ou dados fiscais do mercado.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Corrigir um produto (Priority: P1)

Como usuário da família, quero corrigir o nome, a categoria e a unidade de um produto cadastrado errado, para que a lista de compras, a despensa e as compras mostrem o produto certo.

**Why this priority**: Erros de cadastro hoje são permanentes e se espalham por todas as telas que usam o produto.

**Independent Test**: Cadastrar um produto, editar nome e categoria, e verificar que o catálogo, a lista de compras, a despensa e as compras passam a mostrar os novos valores.

**Acceptance Scenarios**:

1. **Given** um produto da família, **When** o usuário altera o nome e escolhe outra categoria da lista, **Then** o produto é salvo com os novos valores e todas as telas que o mostram passam a exibi-los.
2. **Given** a edição de um produto, **When** o nome não respeita as regras da 011 ou nenhuma categoria da lista está escolhida, **Then** a alteração é recusada com o motivo e o produto não muda.
3. **Given** a edição de um produto, **When** o usuário desiste, **Then** nada muda.
4. **Given** um produto com entradas na despensa, **When** o usuário tenta trocar a unidade, **Then** a alteração é recusada com o motivo e o produto não muda.
5. **Given** um produto usado só em compras ou na lista de compras, **When** o usuário troca a unidade, **Then** o produto é salvo com a nova unidade, e as compras já registradas continuam com a unidade de cada item.

---

### User Story 2 - Categoria da lista padronizada (Priority: P1)

Como usuário da família, quero escolher a categoria de uma lista fixa de categorias de supermercado, para que produtos do mesmo tipo fiquem no mesmo grupo.

**Why this priority**: Sem uma lista fixa, os gastos por categoria (032) não podem ser agrupados.

**Independent Test**: Cadastrar produtos pelo catálogo e pela revisão do cupom, e verificar que a categoria só pode ser escolhida da lista e que nenhum valor fora dela é aceito.

**Acceptance Scenarios**:

1. **Given** o cadastro de um produto no catálogo ou na revisão do cupom, **When** o usuário escolhe a categoria, **Then** só as categorias da lista estão disponíveis.
2. **Given** uma requisição com categoria fora da lista, **When** o sistema a recebe, **Then** ela é recusada e nada é gravado.
3. **Given** produtos cadastrados antes desta feature, **When** a lista padronizada entra em uso, **Then** cada um recebe a categoria da lista que corresponde ao texto antigo, em inglês ou em português, sem diferenciar maiúsculas e acentos, ou Other quando nenhuma corresponde.

---

### User Story 3 - Corrigir um mercado (Priority: P1)

Como usuário da família, quero corrigir o nome de um mercado, para que as compras e o histórico mostrem o nome certo.

**Why this priority**: Mesmo problema do produto, nos mercados.

**Independent Test**: Cadastrar um mercado, registrar uma compra nele, editar o nome e verificar que a lista de mercados, as compras e o histórico de mercado mostram o novo nome.

**Acceptance Scenarios**:

1. **Given** um mercado da família, **When** o usuário altera o nome, **Then** o mercado é salvo e as compras e o histórico de mercado passam a mostrar o novo nome.
2. **Given** a edição de um mercado, **When** o nome não respeita as regras da 013, **Then** a alteração é recusada com o motivo e o mercado não muda.
3. **Given** a edição de um mercado, **When** o usuário desiste, **Then** nada muda.

---

### User Story 4 - Excluir produtos e mercados (Priority: P2)

Como usuário da família, quero excluir um produto ou mercado cadastrado por engano, para que ele não apareça mais nas escolhas.

**Why this priority**: Produtos e mercados errados atrapalham a escolha. A correção (US1 e US3) já resolve boa parte dos casos.

**Independent Test**: Excluir um produto e um mercado sem uso e verificar que somem das listas e das escolhas. Tentar excluir um produto e um mercado em uso e verificar que a exclusão é recusada, dizendo onde estão em uso.

**Acceptance Scenarios**:

1. **Given** um produto ou mercado sem uso, **When** o usuário confirma a exclusão, **Then** ele some do catálogo, da lista de mercados e das escolhas.
2. **Given** a exclusão de um produto ou mercado, **When** o usuário não confirma, **Then** nada muda.
3. **Given** um produto usado em compra, despensa ou lista de compras, **When** o usuário tenta excluí-lo, **Then** a exclusão é recusada com uma mensagem que diz onde ele está em uso, e nada muda.
4. **Given** um mercado usado em compra, **When** o usuário tenta excluí-lo, **Then** a exclusão é recusada com uma mensagem que diz em quantas compras ele está, e nada muda.
5. **Given** um produto sem uso que tem associação de descrição do cupom, **When** o usuário confirma a exclusão, **Then** o produto e a associação são removidos.

---

### Edge Cases

- Dois usuários da família (018) editando o mesmo produto ou mercado: vale a última gravação, como nas edições da Feature 010.
- Um usuário edita ou exclui um produto ou mercado que o outro acabou de excluir: a ação é recusada como item inexistente e a tela recarrega a lista.
- Falha ao salvar ou excluir (rede, servidor): a pessoa não é informada de sucesso sem a alteração ter sido gravada, no padrão de resultado desconhecido das features anteriores.
- Duplo clique em salvar ou excluir: no máximo uma alteração é gravada.
- Produto ou mercado de outra família: tratado como inexistente.

## Interface

- **Tela de referência**: sem mock; seguir `docs/ui-guidelines.md`.
- **Ações principais**:
  - Catálogo de produtos (tela de compras, 011): "Edit" e "Delete" em cada produto; edição de nome, categoria (lista) e unidade, com "Save" e "Cancel".
  - Mercados (013): "Edit" e "Delete" em cada mercado; edição do nome, com "Save" e "Cancel".
  - Exclusão sempre com confirmação.
  - Cadastro de produto no catálogo e na revisão do cupom: categoria escolhida de uma lista, no lugar do campo de texto.
- **Estados**: edição salvando, recusada com motivo (inclusive unidade com despensa) e com resultado desconhecido; exclusão confirmando, recusada por estar em uso (dizendo onde) e com resultado desconhecido; listas carregando, vazias e com erro, distintas entre si.
- **Celular**: a partir de 360 px, edição em uma coluna no próprio item, alvos de toque de pelo menos 44 px e confirmação de exclusão sem sair da tela.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema DEVE permitir que usuários da família editem nome, categoria e unidade de um produto da família, com as regras de validação da 011, observada a regra de unidade em uso (FR-004).
- **FR-002**: O sistema DEVE permitir que usuários da família editem o nome de um mercado da família, com as regras de validação da 013.
- **FR-003**: A categoria de um produto DEVE ser uma das categorias da lista padronizada, na criação e na edição, pelo catálogo e pela revisão do cupom. Valores fora da lista DEVEM ser recusados.
- **FR-004**: A troca de unidade DEVE ser recusada quando o produto tem entradas na despensa, e permitida nos demais casos.
- **FR-005**: O sistema DEVE permitir excluir um produto ou mercado da família, com confirmação explícita.
- **FR-006**: A exclusão DEVE ser recusada para produto usado em compra, despensa ou lista de compras e para mercado usado em compra, com o motivo e onde está em uso. As associações de descrição do cupom DEVEM ser removidas junto com o produto excluído.
- **FR-007**: Os produtos cadastrados antes desta feature DEVEM receber a categoria da lista que corresponde ao texto antigo (inglês ou português, sem diferenciar maiúsculas e acentos) ou Other, sem nenhum produto ficar com categoria fora da lista.
- **FR-008**: Compras, histórico de mercado, despensa e lista de compras DEVEM mostrar o nome e a categoria atuais do produto e o nome atual do mercado.
- **FR-009**: Editar ou excluir produto ou mercado de outra família DEVE ser tratado como item inexistente, sem revelar dados.
- **FR-010**: Uma falha sem resposta ao salvar ou excluir NÃO DEVE ser apresentada como sucesso, e uma nova tentativa NÃO DEVE gravar a alteração duas vezes.

### Key Entities

- **Produto** (Feature 011): nome, categoria e unidade passam a ser editáveis; a categoria passa a ser uma das categorias da lista padronizada.
- **Categoria de produto**: lista fixa, igual para todas as famílias, sem cadastro pelo usuário.
- **Mercado** (Feature 013): o nome passa a ser editável.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Um produto ou mercado corrigido aparece com os novos valores em 100% das telas que o mostram, na próxima consulta.
- **SC-002**: Depois da entrada da feature, 100% dos produtos, antigos e novos, têm uma categoria da lista padronizada.
- **SC-003**: Nenhuma exclusão deixa compra, item da despensa, item da lista de compras ou associação do cupom apontando para produto ou mercado inexistente.
- **SC-004**: Corrigir um produto ou mercado no celular leva no máximo 3 toques além da digitação (editar, alterar, salvar).

## Assumptions

- A lista padronizada é igual para todas as famílias e só muda por uma nova feature.
- Nenhuma tela nova é criada: a edição e a exclusão ficam no catálogo de produtos e na lista de mercados que já existem.
- O agrupamento de gastos por categoria fica para a 032; esta feature só garante categorias padronizadas.
