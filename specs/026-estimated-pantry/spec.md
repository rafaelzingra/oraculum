# Feature Specification: Estimated Pantry

**Feature Branch**: `feat/026-estimated-pantry`

**Created**: 2026-12-13

**Status**: Approved (decisões do Grill incorporadas no modo autônomo, a revisar pelo Rafael)

**Input**: Feature 026 do Product Vision: despensa estimada a partir das compras e da frequência de recompra, com status em estoque, acabando e sem estoque e ajuste manual.

## Contexto e Limites

A despensa da 015 só soma entradas digitadas à mão e não sabe o que ainda existe em casa. Esta feature a substitui: o app estima, a partir das compras registradas (014, 020), se cada produto está em estoque, acabando ou sem estoque, e a família corrige a estimativa com "acabou" e "ainda tenho". A despensa é uma estimativa e pode errar; isso aparece na tela.

### Decisões de Escopo

- **Substitui a 015** (Product Vision): a tela de entradas, as entradas manuais e os endpoints da 015 saem. Os dados da 015 não são migrados, pois eram totais digitados e não compras.
- **Produtos listados**: os que têm pelo menos uma compra. Produto sem compra não aparece.
- **Estimativa** (Grill Q1, Q2): calculada na leitura, sem estoque gravado. Intervalo de recompra do produto = mediana dos intervalos, em dias, entre datas de compra distintas (até os 5 últimos intervalos); com uma só data, 30 dias. Dias decorridos = hoje menos a data de referência (última compra, ou o ajuste manual se for mais recente). Razão = dias decorridos / intervalo: abaixo de 0,75 "em estoque"; de 0,75 a menos de 1,25 "acabando"; a partir de 1,25 "sem estoque". Intervalo mínimo de 1 dia.
- **Ajuste manual** (Grill Q3): "acabou" força "sem estoque"; "ainda tenho" força "em estoque" e reinicia a contagem na data do ajuste. Um ajuste vale até uma compra do produto com data igual ou posterior à do ajuste, que volta à estimativa. Um novo ajuste substitui o anterior.
- **Compras editadas ou excluídas** (020) refletem na hora, pois nada é guardado além do ajuste.
- **Contadores e filtros** (Grill Q4): contadores de produtos, acabando e sem estoque; filtros "All", "Running low" e "Out of stock". Do mock `pantry.png` ficam de fora "Adicionar produto" (entrada manual foi aposentada) e "Essenciais" (conceito não decidido no roadmap).
- **Fora de escopo**, como no Product Vision: controle exato de estoque, consumo item a item, validade, lote, localização. Também fora: sugestão na lista de compras (027), notificações.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Ver o que provavelmente tenho em casa (Priority: P1)

Como usuário da família, quero ver cada produto comprado com seu status estimado, para saber o que tenho sem conferir.

**Independent Test**: Registrar compras de um produto em datas diferentes e abrir a Despensa; conferir o status pelas datas.

**Acceptance Scenarios**:

1. **Given** um produto comprado 3 vezes a cada 10 dias e a última compra há 2 dias, **Then** o status é "In stock".
2. **Given** o mesmo produto com a última compra há 9 dias (razão 0,9), **Then** "Running low"; há 13 dias (razão 1,3), **Then** "Out of stock".
3. **Given** um produto com uma só compra, **Then** o intervalo é 30 dias (em estoque até 22 dias, acabando até 37, depois sem estoque).
4. **Given** um produto sem compra, **Then** ele não aparece.
5. **Given** uma família sem compras, **Then** "No products yet. Register a purchase to see your pantry."; falha na consulta aparece como falha, distinta do vazio.
6. **Given** a tela, **Then** ela avisa "Estimated from your purchases. It can be wrong." e mostra o último dia de compra de cada produto.
7. **Given** compras de outra família, **Then** nada delas aparece.

### User Story 2 - Corrigir a estimativa (Priority: P1)

Como usuário, quero marcar "acabou" ou "ainda tenho", para a estimativa refletir a casa.

**Acceptance Scenarios**:

1. **Given** um produto "In stock", **When** a pessoa toca "Ran out", **Then** vira "Out of stock", marcado como ajustado manualmente.
2. **Given** um produto "Out of stock", **When** toca "Still have", **Then** vira "In stock" e a contagem reinicia hoje.
3. **Given** um ajuste "Ran out", **When** uma nova compra do produto é registrada com data posterior ao ajuste, **Then** o ajuste deixa de valer e o status volta à estimativa.
3a. **Given** a pessoa tocou "Ran out" de manhã, **When** compra o produto no mesmo dia, **Then** o ajuste deixa de valer e o produto aparece "In stock".
4. **Given** um ajuste, **When** a pessoa faz o ajuste oposto, **Then** o novo substitui o anterior.
5. **Given** falha ao ajustar, **Then** o status exibido não muda e a falha é informada.

### User Story 3 - Filtrar e resumir (Priority: P2)

Como usuário, quero ver contadores e filtrar por "Running low" e "Out of stock", para saber o que repor.

**Acceptance Scenarios**:

1. **Given** produtos em vários status, **Then** os contadores mostram total, acabando e sem estoque.
2. **Given** o filtro "Running low", **Then** só esses aparecem, com "Showing M of N products"; filtro sem resultado mostra "No products in this status."

### Edge Cases

- Várias compras do produto no mesmo dia contam como uma data.
- Compra com data futura: dias decorridos nunca ficam negativos (mínimo 0).
- Produto excluído do catálogo (019) some da despensa e seu ajuste é removido com ele.
- Unidades diferentes entre compras do mesmo produto não importam: só a data conta, sem somar quantidades.
- Produto que só tem compras apagadas (020) deixa de aparecer.

## Interface

- **Tela de referência**: `docs/ui/mocks/pantry.png` (cartões com status, contadores, filtros). Segue `docs/ui-guidelines.md`; a rota `#pantry` e o item "Pantry" do menu continuam.
- **Ações principais**: filtrar; "Ran out" e "Still have" por produto.
- **Estados**: carregando, vazio, erro, ajuste em andamento (botões desabilitados), selo "Adjusted manually". Textos em inglês.
- **Celular**: a partir de 360 px, cartões em uma coluna, alvos de 44 px, sem rolagem horizontal.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema DEVE listar os produtos da família com pelo menos uma compra, cada um com status "in_stock", "running_low" ou "out_of_stock", estimado pela regra de Decisões de Escopo.
- **FR-002**: A estimativa DEVE ser calculada na leitura a partir das compras atuais, sem gravar estoque.
- **FR-003**: A pessoa DEVE poder marcar "acabou" ou "ainda tenho" por produto; o ajuste DEVE valer até uma compra de data igual ou posterior à do ajuste e ser identificado na resposta e na tela.
- **FR-004**: A despensa DEVE se identificar como estimativa que pode errar.
- **FR-005**: A tela DEVE trazer contadores e filtros de status.
- **FR-006**: Os dados e ajustes DEVEM ser isolados por família e exigir autenticação.
- **FR-007**: A tela, as entradas manuais e os endpoints da 015 DEVEM ser removidos, assim como a tabela `pantry_entry` e os bloqueios do catálogo que dependiam dela.
- **FR-008**: Esta feature NÃO DEVE controlar estoque exato, consumo, validade, lote, localização, nem alterar a lista de compras.

### Key Entities

- **Status estimado**: derivado, não persistido.
- **Ajuste de despensa**: produto, tipo (acabou ou ainda tenho) e data; um por produto.

## Success Criteria *(mandatory)*

- **SC-001**: Os cenários de status da US1 produzem exatamente os resultados esperados em teste de unidade.
- **SC-002**: Corrigir um produto exige um toque.
- **SC-003**: A despensa de 500 produtos carrega em uma única consulta, sem consulta por produto (verificado por teste de integração que conta as instruções SQL, Solutions, Validação).
- **SC-004**: O fluxo roda a 360 px sem rolagem horizontal.

## Assumptions

- As Features 014, 020 e 021 estão em `develop`.
- A data de hoje é a do fuso America/Sao_Paulo.
- A estimativa melhora com mais compras; com poucas, é grosseira e a tela já avisa.
